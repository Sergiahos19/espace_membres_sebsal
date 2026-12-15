import { Body, Controller, Get, Post } from '@nestjs/common';
import { CalendarService } from './calendar.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';
@Controller('api/calendar')
@Permissions('calendar:view')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}
  @Get('events') list() { return this.calendar.list(); }
  @Permissions('calendar:create')
  @Post('events') create(@Body() body: any) { return this.calendar.create(body); }
}
