import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';
import { ConversationsGateway } from './conversations.gateway.js';
@Module({ controllers: [ConversationsController], providers: [ConversationsService, ConversationsGateway] })
export class ConversationsModule {}
