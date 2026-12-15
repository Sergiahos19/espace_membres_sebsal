import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.calendarEvent.findMany({ include: { owner: { include: { profile: true } }, participants: { include: { user: { include: { profile: true } } } } }, orderBy: { startAt: 'asc' } }); }
  async create(body: any) {
    const event = await this.prisma.calendarEvent.create({ data: { title: body.title, description: body.description, startAt: new Date(body.startAt), endAt: body.endAt ? new Date(body.endAt) : null, location: body.location, meetingUrl: body.meetingUrl, ownerId: body.ownerId, remindersMinutes: body.remindersMinutes ?? [] } });
    if (Array.isArray(body.participantIds)) {
      await this.prisma.calendarParticipant.createMany({ data: body.participantIds.map((userId: string) => ({ eventId: event.id, userId })) });
    }
    await this.prisma.auditLog.create({ data: { action: 'CALENDAR_EVENT_CREATED', entityType: 'CALENDAR_EVENT', entityId: event.id } });
    return event;
  }
}
