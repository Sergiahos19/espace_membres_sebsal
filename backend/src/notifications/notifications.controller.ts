import { Controller, Get, Param, Patch, Req } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';
@Controller('api/notifications')
@Permissions('notifications:view')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}
  @Get() list(@Req() req: any) { return this.notifications.list(req.user.sub); }
  @Permissions('notifications:update')
  @Patch(':id/read') read(@Param('id') id: string) { return this.notifications.markRead(id); }
}
