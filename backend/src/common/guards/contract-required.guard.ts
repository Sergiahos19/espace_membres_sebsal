import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ContractRequiredGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub;
    if (!userId) return true;

    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { contractRequired: true } });
    if (!user?.contractRequired) return true;

    const path = String(request.originalUrl ?? request.url ?? '').split('?')[0];
    const isAllowed = (request.method === 'GET' && path === '/api/contracts/current')
      || (request.method === 'POST' && path === '/api/contracts/sign')
      || (request.method === 'GET' && path === '/api/auth/me');
    if (!isAllowed) throw new ForbiddenException('La signature du contrat est obligatoire avant d’accéder à la plateforme.');
    return true;
  }
}
