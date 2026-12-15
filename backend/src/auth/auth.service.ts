import * as argon2 from 'argon2';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { InitSuperAdminDto, LoginDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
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

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { profile: true, role: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.status === 'SUSPENDED' || user.status === 'ARCHIVED') {
      throw new UnauthorizedException('Account unavailable');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      await this.prisma.loginHistory.create({
        data: { userId: user.id, ipAddress, userAgent, result: 'FAILURE', reason: 'INVALID_PASSWORD' },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email, roleId: user.roleId, superAdmin: user.isSuperAdmin };
    const accessToken = await this.jwt.signAsync(payload, { expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync(payload, { expiresIn: '7d', jwtid: crypto.randomUUID() });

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
}
