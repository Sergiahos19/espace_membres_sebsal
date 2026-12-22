import * as crypto from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { CreateMemberDto } from './members.dto.js';
import { EmailService } from '../email/email.service.js';

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService, private readonly email: EmailService) {}

  async list() {
    return this.prisma.user.findMany({
      where: { isSuperAdmin: false, archivedAt: null },
      include: { profile: true, role: true, department: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { profile: true, role: true, department: true, sessions: true, loginHistory: { orderBy: { createdAt: 'desc' }, take: 20 } },
    });
    if (!user) throw new NotFoundException('Member not found');
    return user;
  }

  async create(dto: CreateMemberDto) {
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email is already in use');
    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role) throw new NotFoundException('Role not found');
    const contractSignPermission = await this.prisma.permission.upsert({
      where: { resource_action: { resource: 'contracts', action: 'sign' } },
      update: { description: 'Signer un contrat' },
      create: { resource: 'contracts', action: 'sign', description: 'Signer un contrat' },
    });
    await this.prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: contractSignPermission.id } },
      update: {},
      create: { roleId: role.id, permissionId: contractSignPermission.id },
    });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await this.prisma.user.create({
      data: {
        email,
        status: 'INVITED',
        accountKind: 'MEMBER',
        contractRequired: true,
        roleId: role.id,
        profile: {
          create: {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            phone: dto.phone,
            jobTitle: dto.jobTitle,
            responsibilities: dto.responsibilities,
          },
        },
        invitations: {
          create: { tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
        },
        settings: { create: {} },
        notificationPrefs: { create: {} },
      },
      include: { profile: true, invitations: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });

    await this.prisma.auditLog.create({ data: { action: 'MEMBER_CREATED', entityType: 'USER', entityId: user.id } });
    const baseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    await this.email.sendInvitation(email, `${baseUrl}/activate?token=${rawToken}`);
    return { id: user.id, email: user.email, status: user.status, activationExpiresAt: user.invitations[0]?.expiresAt };
  }

  async setStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED') {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Member not found');
    if (user.isSuperAdmin) throw new ConflictException('The principal administrator cannot be changed');

    const updated = await this.prisma.user.update({
      where: { id },
      data: { status, archivedAt: status === 'ARCHIVED' ? new Date() : null },
    });
    await this.prisma.auditLog.create({ data: { action: `MEMBER_${status}`, entityType: 'USER', entityId: id } });
    return updated;
  }

  async update(id: string, dto: { email?: string; firstName?: string; lastName?: string; phone?: string; jobTitle?: string; responsibilities?: string; roleId?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { profile: true } });
    if (!user) throw new NotFoundException('Membre introuvable.');
    if (user.isSuperAdmin) throw new ConflictException('Le compte administrateur principal ne peut pas être modifié ici.');

    const email = dto.email?.trim().toLowerCase();
    if (email && email !== user.email) {
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) throw new ConflictException('Cette adresse e-mail est déjà utilisée.');
    }
    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) throw new NotFoundException('Rôle introuvable.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: { email, roleId: dto.roleId } });
      await tx.userProfile.upsert({
        where: { userId: id },
        update: {
          firstName: dto.firstName?.trim(),
          lastName: dto.lastName?.trim(),
          phone: dto.phone,
          jobTitle: dto.jobTitle,
          responsibilities: dto.responsibilities,
        },
        create: {
          userId: id,
          firstName: dto.firstName?.trim() ?? '',
          lastName: dto.lastName?.trim() ?? '',
          phone: dto.phone,
          jobTitle: dto.jobTitle,
          responsibilities: dto.responsibilities,
        },
      });
      return tx.user.findUnique({ where: { id }, include: { profile: true, role: true } });
    });
    await this.prisma.auditLog.create({ data: { action: 'MEMBER_UPDATED', entityType: 'USER', entityId: id } });
    return updated;
  }

  async remove(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Member not found');
    if (user.isSuperAdmin) throw new ConflictException('The principal administrator cannot be deleted');
    await this.prisma.user.update({ where: { id }, data: { archivedAt: new Date(), status: 'ARCHIVED' } });
    await this.prisma.auditLog.create({ data: { action: 'MEMBER_ARCHIVED', entityType: 'USER', entityId: id } });
    return { deleted: true };
  }

  async resendInvitation(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { invitations: true } });
    if (!user) throw new NotFoundException('Membre introuvable');
    if (user.status === 'ACTIVE') throw new ConflictException('Ce compte est déjà activé');
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await this.prisma.invitation.updateMany({ where: { userId: id, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
    await this.prisma.invitation.create({ data: { userId: id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
    const baseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    await this.email.sendInvitation(user.email, `${baseUrl}/activate?token=${rawToken}`);
    return { sent: true };
  }
}
