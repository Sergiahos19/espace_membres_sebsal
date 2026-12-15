import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}
  audit() { return this.prisma.auditLog.findMany({ include: { actor: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }); }
  logins() { return this.prisma.loginHistory.findMany({ include: { user: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }); }
}
