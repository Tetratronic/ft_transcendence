import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { ChatService } from './chat.service';
import {
  ConversationRoomDto,
  ReadChatConversationEventDto,
  SendChatMessageEventDto,
} from './dto/chat-events.dto';

type AuthenticatedSocket = Socket & {
  data: {
    userId: string;
  };
};

@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  afterInit(server: Server) {
    server.use((client, next) => {
      void this.authenticate(client)
        .then(() => next())
        .catch(() => next(new Error('Unauthorized')));
    });
  }

  handleConnection(client: AuthenticatedSocket) {
    client.emit('chat.connected', { userId: client.data.userId });
  }

  @SubscribeMessage('conversation.join')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    return this.runSocketAction(async () => {
      await this.chatService.assertConversationParticipant(
        client.data.userId,
        payload.conversationId,
      );
      await client.join(this.roomName(payload.conversationId));

      const result = { conversationId: payload.conversationId };
      client.emit('conversation.joined', result);
      return result;
    });
  }

  @SubscribeMessage('conversation.leave')
  async handleLeaveConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    await client.leave(this.roomName(payload.conversationId));
    const result = { conversationId: payload.conversationId };
    client.emit('conversation.left', result);
    return result;
  }

  @SubscribeMessage('message.send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SendChatMessageEventDto,
  ) {
    return this.runSocketAction(async () => {
      const { conversationId, ...messageDto } = payload;
      const message = await this.chatService.sendMessage(
        client.data.userId,
        conversationId,
        messageDto,
      );
      this.publishMessage(conversationId, message);
      return message;
    });
  }

  @SubscribeMessage('typing.started')
  async handleTypingStarted(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    return this.broadcastTyping(client, payload.conversationId, 'typing.started');
  }

  @SubscribeMessage('typing.stopped')
  async handleTypingStopped(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    return this.broadcastTyping(client, payload.conversationId, 'typing.stopped');
  }

  @SubscribeMessage('conversation.read')
  async handleConversationRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ReadChatConversationEventDto,
  ) {
    return this.runSocketAction(async () => {
      const readState = await this.chatService.markConversationAsRead(
        client.data.userId,
        payload.conversationId,
        payload.lastReadMessageId,
      );
      this.publishReadState(payload.conversationId, {
        userId: client.data.userId,
        ...readState,
      });
      return readState;
    });
  }

  publishMessage(conversationId: string, message: unknown) {
    this.server.to(this.roomName(conversationId)).emit('message.created', message);
  }

  publishReadState(conversationId: string, readState: unknown) {
    this.server.to(this.roomName(conversationId)).emit('conversation.read', readState);
  }
}
