import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CalendarService } from './calendar.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';
@Controller('api/calendar')
@Permissions('calendar:view')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}
  @Get('events') list() { return this.calendar.list(); }
  @Permissions('calendar:create')
  @Post('events') create(@Body() body: any) { return this.calendar.create(body); }
  @Permissions('calendar:create')
  @Patch('events/:id') update(@Param('id') id: string, @Body() body: any) { return this.calendar.update(id, body); }
  @Permissions('calendar:create')
  @Delete('events/:id') remove(@Param('id') id: string) { return this.calendar.remove(id); }
}
