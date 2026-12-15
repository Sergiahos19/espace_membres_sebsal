import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { ActivitiesService } from './activities.service.js';
@Controller('api/activities')
@Permissions('activities:view')
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}
  @Get() list() { return this.activities.list(); }
  @Permissions('activities:create')
  @Post() create(@Body() body: any) { return this.activities.create(body); }
  @Permissions('activities:update')
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.activities.update(id, body); }
}
