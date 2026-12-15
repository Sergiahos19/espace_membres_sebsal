import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';
@Controller('api/notifications')
@Permissions('notifications:view')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}
  @Get() list(@Query('userId') userId: string) { return this.notifications.list(userId); }
  @Permissions('notifications:update')
  @Patch(':id/read') read(@Param('id') id: string) { return this.notifications.markRead(id); }
}
