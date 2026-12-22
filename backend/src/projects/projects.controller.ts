import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';

@Controller('api/projects')
@Permissions('projects:view')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}
  @Get() list() { return this.projects.list(); }
  @Permissions('projects:create')
  @Post() create(@Body() body: any) { return this.projects.create(body); }
  @Get(':id') findOne(@Param('id') id: string) { return this.projects.findOne(id); }
  @Permissions('projects:update')
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.projects.update(id, body); }
  @Permissions('projects:update')
  @Delete(':id') remove(@Param('id') id: string) { return this.projects.remove(id); }
}
