import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';
@Controller('api/tasks')
@Permissions('tasks:view')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}
  @Get() list() { return this.tasks.list(); }
  @Permissions('tasks:create')
  @Post() create(@Body() body: any) { return this.tasks.create(body); }
  @Permissions('tasks:update')
  @Patch(':id/status') status(@Param('id') id: string, @Body() body: { status: any; comment?: string }) { return this.tasks.setStatus(id, body.status, body.comment); }
  @Permissions('tasks:update')
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.tasks.update(id, body); }
  @Permissions('tasks:update')
  @Delete(':id') remove(@Param('id') id: string) { return this.tasks.remove(id); }
}
