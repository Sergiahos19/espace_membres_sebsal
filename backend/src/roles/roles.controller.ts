import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { RolesService } from './roles.service.js';
@Controller('api/roles')
@Permissions('roles:manage')
export class RolesController {
  constructor(private readonly roles: RolesService) {}
  @Get() list() { return this.roles.list(); }
  @Get('permissions') permissions() { return this.roles.permissionCatalog(); }
  @Post() create(@Body() body: any) { return this.roles.create(body); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.roles.update(id, body); }
  @Delete(':id') remove(@Param('id') id: string) { return this.roles.remove(id); }
}
