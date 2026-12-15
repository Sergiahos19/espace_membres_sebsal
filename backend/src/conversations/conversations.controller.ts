import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { ConversationsService } from './conversations.service.js';
@Controller('api/conversations')
@Permissions('discussions:view')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}
  @Get('general') general() { return this.conversations.general(); }
  @Get('projects/:projectId') project(@Param('projectId') projectId: string, @Req() req: any) { return this.conversations.project(projectId, req.user.sub); }
  @Permissions('discussions:send')
  @Post(':id/messages') send(@Param('id') conversationId: string, @Req() req: any, @Body() body: { content: string; replyToId?: string }) { return this.conversations.send(conversationId, req.user.sub, body.content, body.replyToId); }
}
