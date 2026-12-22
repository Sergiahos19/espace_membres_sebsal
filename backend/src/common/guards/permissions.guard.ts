import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, ResourceAction } from '../decorators/permissions.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<ResourceAction[]>(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest();
    if (request.user?.superAdmin) return true;

    const userId = request.user?.sub;
    if (!userId) throw new ForbiddenException('Authenticated identity required');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: { include: { permissions: { include: { permission: true } } } }, directPermissions: { include: { permission: true } } },
    });
    if (!user) throw new ForbiddenException('User not found');
    if (user.contractRequired && required.every((permission) => permission === 'contracts:sign')) return true;

    const permissions = new Set<string>([
      ...((user.role?.permissions ?? []).map((item) => `${item.permission.resource}:${item.permission.action}`)),
      ...user.directPermissions.filter((item) => item.granted).map((item) => `${item.permission.resource}:${item.permission.action}`),
    ]);

    if (!required.every((permission) => permissions.has(permission))) throw new ForbiddenException('Insufficient permissions');
    return true;
  }
}
