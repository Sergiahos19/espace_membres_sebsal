import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.activity.findMany({ where: { archivedAt: null }, include: { owner: { include: { profile: true } }, members: { include: { user: { include: { profile: true } } } }, project: true }, orderBy: { startAt: 'asc' } }); }
  async create(body: any) {
    const activity = await this.prisma.activity.create({ data: { title: body.title, description: body.description, ownerId: body.ownerId, projectId: body.projectId, status: body.status ?? 'UPCOMING', priority: body.priority ?? 'NORMAL', startAt: body.startAt ? new Date(body.startAt) : null, dueAt: body.dueAt ? new Date(body.dueAt) : null } });
    await this.prisma.auditLog.create({ data: { action: 'ACTIVITY_CREATED', entityType: 'ACTIVITY', entityId: activity.id } });
    return activity;
  }
  async update(id: string, body: any) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });
    if (!activity) throw new NotFoundException('Activity not found');
    return this.prisma.activity.update({ where: { id }, data: { title: body.title, description: body.description, ownerId: body.ownerId, status: body.status, priority: body.priority, startAt: body.startAt ? new Date(body.startAt) : undefined, dueAt: body.dueAt ? new Date(body.dueAt) : undefined } });
  }
}
