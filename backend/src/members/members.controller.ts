import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { MembersService } from './members.service.js';
import { CreateMemberDto } from './members.dto.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';

@Permissions('members:manage')

@Controller('api/members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  list() { return this.members.list(); }

  @Post()
  create(@Body() dto: CreateMemberDto) { return this.members.create(dto); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.members.findOne(id); }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body() body: { status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED' }) {
    return this.members.setStatus(id, body.status);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: { email?: string; firstName?: string; lastName?: string; phone?: string; jobTitle?: string; responsibilities?: string; roleId?: string }) {
    return this.members.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.members.remove(id); }

  @Post(':id/resend-invitation')
  resendInvitation(@Param('id') id: string) { return this.members.resendInvitation(id); }
}
