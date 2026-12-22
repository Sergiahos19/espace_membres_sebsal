import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.task.findMany({ where: { archivedAt: null }, include: { assignments: { include: { user: { include: { profile: true } } } }, project: true, activity: true }, orderBy: { dueAt: 'asc' } }); }
  async create(body: any) {
    const task = await this.prisma.task.create({ data: { title: body.title, description: body.description, ownerId: body.ownerId, projectId: body.projectId, activityId: body.activityId, status: body.status ?? 'TODO', priority: body.priority ?? 'NORMAL', dueAt: body.dueAt ? new Date(body.dueAt) : null } });
    if (Array.isArray(body.assignmentIds)) {
      await this.prisma.taskAssignment.createMany({ data: body.assignmentIds.map((userId: string) => ({ taskId: task.id, userId })) });
    }
    await this.prisma.auditLog.create({ data: { action: 'TASK_CREATED', entityType: 'TASK', entityId: task.id } });
    return task;
  }
  async setStatus(id: string, status: any, comment?: string) {
    const existing = await this.prisma.task.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Task not found');
    await this.prisma.taskStatusHistory.create({ data: { taskId: id, oldStatus: existing.status, newStatus: status, comment } });
    const updated = await this.prisma.task.update({ where: { id }, data: { status } });
    await this.prisma.auditLog.create({ data: { action: 'TASK_STATUS_CHANGED', entityType: 'TASK', entityId: id } });
    return updated;
  }
  async update(id: string, body: any) {
    const existing = await this.prisma.task.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tâche introuvable');
    return this.prisma.task.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        status: body.status,
        priority: body.priority,
        dueAt: body.dueAt ? new Date(body.dueAt) : undefined,
      },
    });
  }
  async remove(id: string) {
    const existing = await this.prisma.task.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tâche introuvable');
    await this.prisma.task.update({ where: { id }, data: { archivedAt: new Date() } });
    await this.prisma.auditLog.create({ data: { action: 'TASK_ARCHIVED', entityType: 'TASK', entityId: id } });
    return { deleted: true };
  }
}
