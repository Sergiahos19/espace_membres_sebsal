import * as crypto from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class ContractsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.contract.findMany({
      where: { archivedAt: null },
      include: { versions: { where: { archivedAt: null }, orderBy: { versionNumber: 'desc' } }, signatures: { include: { user: { include: { profile: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async currentForSignature(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { contractRequired: true } });
    if (!user) throw new NotFoundException('Compte introuvable.');
    if (!user.contractRequired) throw new ConflictException('Aucune signature de contrat n’est requise pour ce compte.');

    const contract = await this.prisma.contract.findFirst({
      where: { status: 'READY', archivedAt: null },
      include: { versions: { where: { archivedAt: null }, orderBy: { versionNumber: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
    });
    const version = contract?.versions[0];
    if (!contract || !version) throw new NotFoundException('Aucun contrat actif n’a été configuré par l’administration.');
    return { contractId: contract.id, title: version.title, versionId: version.id, versionNumber: version.versionNumber, content: version.contentHtml };
  }

  async signatureForUser(userId: string) {
    return this.prisma.contractSignature.findFirst({
      where: { userId },
      include: { contractVersion: true },
      orderBy: { signedAt: 'desc' },
    });
  }

  async saveTemplate(userId: string, body: { title: string; content: string }) {
    const title = body.title?.trim();
    const content = body.content?.trim();
    if (!title || !content) throw new BadRequestException('Le titre et le contenu du contrat sont obligatoires.');

    const current = await this.prisma.contract.findFirst({
      where: { status: 'READY', archivedAt: null },
      include: { versions: { where: { archivedAt: null }, orderBy: { versionNumber: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
    });

    return this.prisma.$transaction(async (tx) => {
      const contract = current
        ? await tx.contract.update({ where: { id: current.id }, data: { title, status: 'READY' } })
        : await tx.contract.create({ data: { title, status: 'READY' } });
      const version = await tx.contractVersion.create({
        data: {
          contractId: contract.id,
          versionNumber: (current?.versions[0]?.versionNumber ?? 0) + 1,
          title,
          contentHtml: content,
          approvedAt: new Date(),
          approvedById: userId,
        },
      });
      await tx.auditLog.create({
        data: { actorId: userId, action: 'CONTRACT_VERSION_PUBLISHED', entityType: 'CONTRACT_VERSION', entityId: version.id },
      });
      return { contractId: contract.id, versionId: version.id, versionNumber: version.versionNumber, title, content };
    });
  }

  async sign(userId: string, body: { contractId: string; contractVersionId: string; method: 'CANVAS' | 'IMPORTED_IMAGE'; signatureImageUrl?: string; consent: boolean }, ipAddress?: string, userAgent?: string) {
    if (!body.consent) throw new BadRequestException('Votre consentement explicite est requis.');
    if (!body.signatureImageUrl || body.signatureImageUrl.length > 2_000_000 || !/^data:image\/(?:png|jpeg);base64,/.test(body.signatureImageUrl)) {
      throw new BadRequestException('La signature doit être une image PNG ou JPEG de moins de 1,5 Mo.');
    }
    if (body.method !== 'CANVAS' && body.method !== 'IMPORTED_IMAGE') throw new BadRequestException('Méthode de signature invalide.');
    const version = await this.prisma.contractVersion.findUnique({ where: { id: body.contractVersionId } });
    if (!version || version.contractId !== body.contractId || version.archivedAt) throw new NotFoundException('Version de contrat introuvable.');
    const activeVersion = await this.currentForSignature(userId);
    if (activeVersion.versionId !== version.id) throw new ConflictException('Cette version du contrat n’est plus celle à signer.');

    const integritySource = JSON.stringify({ content: version.contentHtml, contractId: body.contractId, contractVersionId: body.contractVersionId, userId, signatureImageUrl: body.signatureImageUrl, consent: body.consent });
    const documentSha256 = crypto.createHash('sha256').update(integritySource).digest('hex');
    return this.prisma.$transaction(async (tx) => {
      const signature = await tx.contractSignature.create({ data: { contractId: body.contractId, contractVersionId: body.contractVersionId, userId, method: body.method, signatureImageUrl: body.signatureImageUrl, consentText: 'Je confirme mon identité, avoir pris connaissance du contrat et vouloir le signer électroniquement.', documentSha256, ipAddress, userAgent } });
      await tx.user.update({ where: { id: userId }, data: { contractRequired: false } });
      await tx.auditLog.create({ data: { actorId: userId, action: 'CONTRACT_SIGNED', entityType: 'CONTRACT_VERSION', entityId: body.contractVersionId, newValue: { documentSha256, method: body.method } } });
      return signature;
    });
  }
}
