import * as crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class ContractsService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.contract.findMany({ include: { versions: true, signatures: { include: { user: { include: { profile: true } } } } }, orderBy: { createdAt: 'desc' } }); }
  async sign(body: { contractId: string; contractVersionId: string; userId: string; method: 'CANVAS' | 'IMPORTED_IMAGE'; signatureImageUrl?: string; consent: boolean }, ipAddress?: string, userAgent?: string) {
    if (!body.consent) throw new BadRequestException('Explicit consent is required');
    if (!body.signatureImageUrl) throw new BadRequestException('Signature image is required');
    const version = await this.prisma.contractVersion.findUnique({ where: { id: body.contractVersionId } });
    if (!version || version.contractId !== body.contractId) throw new NotFoundException('Contract version not found');

    const integritySource = JSON.stringify({ contractId: body.contractId, contractVersionId: body.contractVersionId, userId: body.userId, signatureImageUrl: body.signatureImageUrl, consent: body.consent });
    const documentSha256 = crypto.createHash('sha256').update(integritySource).digest('hex');
    const signature = await this.prisma.contractSignature.create({ data: { contractId: body.contractId, contractVersionId: body.contractVersionId, userId: body.userId, method: body.method, signatureImageUrl: body.signatureImageUrl, consentText: 'I confirm my identity and intent to sign this contract version.', documentSha256, ipAddress, userAgent } });
    await this.prisma.user.update({ where: { id: body.userId }, data: { contractRequired: false } });
    await this.prisma.auditLog.create({ data: { actorId: body.userId, action: 'CONTRACT_SIGNED', entityType: 'CONTRACT_VERSION', entityId: body.contractVersionId, newValue: { documentSha256, method: body.method } } });
    return signature;
  }
}
