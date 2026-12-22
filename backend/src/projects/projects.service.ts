import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.project.findMany({ where: { archivedAt: null }, include: { owner: { include: { profile: true } }, members: { include: { user: { include: { profile: true } } } } }, orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({ where: { id }, include: { owner: { include: { profile: true } }, members: { include: { user: { include: { profile: true } } } }, tasks: true, activities: true, statusHistory: { orderBy: { createdAt: 'desc' } } } });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async create(body: any) {
    const project = await this.prisma.project.create({ data: {
      name: body.name,
      description: body.description,
      objectives: body.objectives,
      ownerId: body.ownerId,
      status: body.status ?? 'UPCOMING',
      visibility: body.visibility ?? 'ORGANIZATION',
      priority: body.priority ?? 'NORMAL',
      progress: 0,
      startDate: body.startDate ? new Date(body.startDate) : null,
      endDate: body.endDate ? new Date(body.endDate) : null,
    } });
    await this.prisma.auditLog.create({ data: { action: 'PROJECT_CREATED', entityType: 'PROJECT', entityId: project.id } });
    return project;
  }

  async update(id: string, body: any) {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');

    if (body.status && body.status !== existing.status) {
      await this.prisma.projectStatusHistory.create({ data: { projectId: id, oldStatus: existing.status, newStatus: body.status, comment: body.statusComment } });
    }

    const project = await this.prisma.project.update({ where: { id }, data: {
      name: body.name,
      description: body.description,
      objectives: body.objectives,
      ownerId: body.ownerId,
      status: body.status,
      visibility: body.visibility,
      priority: body.priority,
      progress: body.progress,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
      archivedAt: body.archived ? new Date() : undefined,
    } });
    await this.prisma.auditLog.create({ data: { action: 'PROJECT_UPDATED', entityType: 'PROJECT', entityId: id } });
    return project;
  }

  async remove(id: string) {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Projet introuvable');
    await this.prisma.project.update({ where: { id }, data: { archivedAt: new Date() } });
    await this.prisma.auditLog.create({ data: { action: 'PROJECT_ARCHIVED', entityType: 'PROJECT', entityId: id } });
    return { deleted: true };
  }
}
