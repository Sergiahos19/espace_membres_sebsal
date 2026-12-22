import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.role.findMany({ include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } }, orderBy: { name: 'asc' } }); }
  async create(body: { name: string; description?: string; permissions?: string[] }) {
    const existing = await this.prisma.role.findUnique({ where: { name: body.name } });
    if (existing) throw new ConflictException('Role name already exists');
    const role = await this.prisma.role.create({ data: { name: body.name, description: body.description } });
    if (body.permissions?.length) {
      await this.prisma.rolePermission.createMany({ data: body.permissions.map((permissionId) => ({ roleId: role.id, permissionId })) });
    }
    await this.prisma.auditLog.create({ data: { action: 'ROLE_CREATED', entityType: 'ROLE', entityId: role.id } });
    return role;
  }
  async update(id: string, body: { name?: string; description?: string; permissionIds?: string[] }) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new ConflictException('System roles cannot be modified');
    await this.prisma.$transaction(async (tx) => {
      await tx.role.update({ where: { id }, data: { name: body.name, description: body.description } });
      if (body.permissionIds) {
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        await tx.rolePermission.createMany({ data: body.permissionIds.map((permissionId) => ({ roleId: id, permissionId })) });
      }
    });
    await this.prisma.auditLog.create({ data: { action: 'ROLE_UPDATED', entityType: 'ROLE', entityId: id } });
    return this.list().then((roles) => roles.find((item) => item.id === id));
  }

  async remove(id: string) {
    const role = await this.prisma.role.findUnique({ where: { id }, include: { users: true } });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new ConflictException('System roles cannot be deleted');
    if (role.users.length) throw new ConflictException('This role is assigned to members');
    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await this.prisma.role.delete({ where: { id } });
    await this.prisma.auditLog.create({ data: { action: 'ROLE_DELETED', entityType: 'ROLE', entityId: id } });
    return { deleted: true };
  }
}
