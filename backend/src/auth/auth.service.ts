import * as argon2 from 'argon2';
import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { ActivateAccountDto, ForgotPasswordDto, InitSuperAdminDto, LoginDto, ResetPasswordDto } from './auth.dto.js';
import { EmailService } from '../email/email.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly emailService: EmailService,
  ) {}

  async initStatus() {
    const superAdmin = await this.prisma.user.findFirst({
      where: { isSuperAdmin: true },
      select: { id: true, email: true },
    });
    return { initialized: Boolean(superAdmin), requiresInitialization: !superAdmin };
  }

  async initializeSuperAdmin(dto: InitSuperAdminDto) {
    const existing = await this.prisma.user.findFirst({ where: { isSuperAdmin: true } });
    if (existing) throw new ConflictException('Super administrator already initialized');

    const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existingEmail) throw new ConflictException('Email is already in use');

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 3,
      parallelism: 1,
    });

    const user = await this.prisma.$transaction(async (tx) => {
      const role = await tx.role.upsert({
        where: { name: 'Super Administrateur' },
        update: {},
        create: { name: 'Super Administrateur', description: 'Administration principale unique', isSystem: true },
      });

      return tx.user.create({
        data: {
          email: dto.email.toLowerCase(),
          passwordHash,
          status: 'ACTIVE',
          accountKind: 'SUPER_ADMIN',
          isSuperAdmin: true,
          emailVerifiedAt: new Date(),
          contractRequired: false,
          roleId: role.id,
          profile: {
            create: { firstName: dto.firstName.trim(), lastName: dto.lastName.trim() },
          },
        },
        include: { profile: true, role: true },
      });
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'SUPER_ADMIN_INITIALIZED',
        entityType: 'USER',
        entityId: user.id,
      },
    });

    return { id: user.id, email: user.email, accountKind: user.accountKind };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user?.passwordHash) {
      throw new NotFoundException('Cette adresse e-mail n’est liée à aucun compte.');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    await this.prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
    });

    const baseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const sent = await this.emailService.sendPasswordReset(email, `${baseUrl}/reset-password?token=${token}`);
    if (!sent) {
      throw new BadRequestException('Le compte existe, mais le lien n’a pas pu être envoyé. Vérifiez la configuration e-mail.');
    }

    return { message: 'Un lien de réinitialisation a été envoyé à cette adresse e-mail.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = crypto.createHash('sha256').update(dto.token).digest('hex');
    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
      throw new BadRequestException('Le lien est invalide ou expiré');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 3,
      parallelism: 1,
    });

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
      this.prisma.session.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);

    await this.prisma.auditLog.create({
      data: { actorId: reset.userId, action: 'PASSWORD_RESET', entityType: 'USER', entityId: reset.userId },
    });

    return { message: 'Mot de passe réinitialisé. Vous pouvez maintenant vous connecter.' };
  }

  async activateAccount(dto: ActivateAccountDto) {
    const tokenHash = crypto.createHash('sha256').update(dto.token).digest('hex');
    const invitation = await this.prisma.invitation.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!invitation || invitation.usedAt || invitation.revokedAt || invitation.expiresAt <= new Date()) {
      throw new BadRequestException('Le lien d’invitation est invalide ou expiré.');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 3,
      parallelism: 1,
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: invitation.userId },
        data: { passwordHash, status: 'ACTIVE', emailVerifiedAt: new Date() },
      }),
      this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { usedAt: new Date() },
      }),
    ]);
    await this.prisma.auditLog.create({
      data: { actorId: invitation.userId, action: 'MEMBER_ACTIVATED', entityType: 'USER', entityId: invitation.userId },
    });
    return { message: 'Compte activé. Vous pouvez maintenant vous connecter.' };
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    if (!dto.email?.trim() || !dto.password) {
      throw new BadRequestException('Adresse e-mail et mot de passe requis.');
    }
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: { profile: true, role: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Adresse e-mail ou mot de passe incorrect.');
    }
    if (user.status === 'SUSPENDED' || user.status === 'ARCHIVED') {
      throw new UnauthorizedException('Ce compte est suspendu ou indisponible.');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      await this.prisma.loginHistory.create({
        data: { userId: user.id, ipAddress, userAgent, result: 'FAILURE', reason: 'INVALID_PASSWORD' },
      });
      throw new UnauthorizedException('Adresse e-mail ou mot de passe incorrect.');
    }

    const payload = { sub: user.id, email: user.email, roleId: user.roleId, superAdmin: user.isSuperAdmin };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = await this.jwt.signAsync({ ...payload, jti: crypto.randomUUID() });

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
      this.prisma.loginHistory.create({
        data: { userId: user.id, ipAddress, userAgent, result: 'SUCCESS' },
      }),
      this.prisma.session.create({
        data: {
          userId: user.id,
          refreshHash: await argon2.hash(refreshToken),
          ipAddress,
          userAgent,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      }),
    ]);

    return { accessToken, refreshToken, contractRequired: user.contractRequired, user: { id: user.id, email: user.email, accountKind: user.accountKind, profile: user.profile, role: user.role } };
  }

  async currentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, role: true, settings: true },
    });
    if (!user) throw new UnauthorizedException('Utilisateur introuvable.');
    return {
      id: user.id,
      email: user.email,
      accountKind: user.accountKind,
      isSuperAdmin: user.isSuperAdmin,
      contractRequired: user.contractRequired,
      profile: user.profile,
      role: user.role,
      settings: user.settings,
    };
  }

  async updateCurrentUser(userId: string, dto: { email?: string; password?: string; firstName?: string; lastName?: string; phone?: string; jobTitle?: string; responsibilities?: string; description?: string }) {
    const email = dto.email?.trim().toLowerCase();
    if (email) {
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing && existing.id !== userId) throw new ConflictException('Cette adresse e-mail est déjà utilisée.');
    }

    return this.prisma.$transaction(async (tx) => {
      if (email) await tx.user.update({ where: { id: userId }, data: { email } });
      if (dto.password?.trim()) {
        const passwordHash = await argon2.hash(dto.password);
        await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      }
      await tx.userProfile.upsert({
        where: { userId },
        update: {
          firstName: dto.firstName?.trim(),
          lastName: dto.lastName?.trim(),
          phone: dto.phone,
          jobTitle: dto.jobTitle,
          responsibilities: dto.responsibilities,
          description: dto.description,
        },
        create: {
          userId,
          firstName: dto.firstName?.trim() || '',
          lastName: dto.lastName?.trim() || '',
          phone: dto.phone,
          jobTitle: dto.jobTitle,
          responsibilities: dto.responsibilities,
          description: dto.description,
        },
      });
      return tx.user.findUnique({
        where: { id: userId },
        include: { profile: true, role: true, settings: true },
      });
    });
  }
}
