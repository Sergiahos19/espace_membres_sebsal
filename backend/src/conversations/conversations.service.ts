import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}
  async general() {
    const conversation = await this.prisma.conversation.findFirst({ where: { type: 'GENERAL', projectId: null }, include: { messages: { orderBy: { createdAt: 'asc' }, take: 100, include: { reads: true, attachments: { include: { attachment: true } } } } } });
    if (conversation) return conversation;
    return this.prisma.conversation.create({ data: { type: 'GENERAL', name: 'Discussion générale' }, include: { messages: true } });
  }
  async project(projectId: string, userId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId }, include: { members: true } });
    if (!project) throw new NotFoundException('Project not found');
    if (project.visibility === 'PROJECT_MEMBERS' && !project.members.some((member) => member.userId === userId)) throw new ForbiddenException('Project access denied');
    return this.prisma.conversation.findFirst({ where: { type: 'PROJECT', projectId }, include: { messages: { orderBy: { createdAt: 'asc' }, take: 100 } } });
  }
  async send(conversationId: string, authorId: string, content: string, replyToId?: string) {
    const conversation = await this.prisma.conversation.findUnique({ where: { id: conversationId } });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return this.prisma.message.create({ data: { conversationId, authorId, content, replyToId }, include: { reads: true } });
  }
}
