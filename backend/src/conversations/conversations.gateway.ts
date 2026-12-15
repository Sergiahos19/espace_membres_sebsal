import { SubscribeMessage, WebSocketGateway, WebSocketServer, ConnectedSocket, MessageBody, OnGatewayConnection } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { ConversationsService } from './conversations.service.js';

@WebSocketGateway({ cors: { origin: process.env.FRONTEND_URL ?? 'http://localhost:5173', credentials: true } })
export class ConversationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwt: JwtService, private readonly conversations: ConversationsService) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token;
    if (!token) { client.disconnect(true); return; }
    try { await this.jwt.verifyAsync(token); } catch { client.disconnect(true); }
  }

  @SubscribeMessage('conversation:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string }) {
    await client.join(`conversation:${body.conversationId}`);
  }

  @SubscribeMessage('conversation:send')
  async send(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string; content: string; replyToId?: string }) {
    const token = client.handshake.auth?.token;
    const payload = await this.jwt.verifyAsync(token);
    const message = await this.conversations.send(body.conversationId, payload.sub, body.content, body.replyToId);
    this.server.to(`conversation:${body.conversationId}`).emit('conversation:message', message);
  }
}
