import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { ChatService } from './chat.service';
import { ChatClientEvent, ChatServerEvent } from './chat.types';
import type {
  ChatMessagePayload,
  ChatReadStatePayload,
  ChatTypingPayload,
  DeletedChatMessagePayload,
} from './chat.types';
import {
  ConversationRoomDto,
  DeleteChatMessageEventDto,
  EditChatMessageEventDto,
  ReadChatConversationEventDto,
  SendChatMessageEventDto,
} from './dto/chat-events.dto';

type AuthenticatedSocket = Socket & {
  data: {
    userId: string;
  };
};

// Cross-Origin Resource Sharing (CORS) is a security feature implemented by web browsers that restricts web pages from making requests to a different domain
@WebSocketGateway({
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  },
})
// implements: like an interface
export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server!: Server;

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
    client.emit(ChatServerEvent.Connected, { userId: client.data.userId });
  }

  @SubscribeMessage(ChatClientEvent.ConversationJoin)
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
      client.emit(ChatServerEvent.ConversationJoined, result);
      return result;
    });
  }

  @SubscribeMessage(ChatClientEvent.ConversationLeave)
  async handleLeaveConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    await client.leave(this.roomName(payload.conversationId));
    const result = { conversationId: payload.conversationId };
    client.emit(ChatServerEvent.ConversationLeft, result);
    return result;
  }

  @SubscribeMessage(ChatClientEvent.MessageSend)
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

  @SubscribeMessage(ChatClientEvent.MessageEdit)
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: EditChatMessageEventDto,
  ) {
    return this.runSocketAction(async () => {
      const message = await this.chatService.editMessage(
        client.data.userId,
        payload.messageId,
        payload.content,
      );
      this.publishMessageUpdated(message.conversationId, message);
      return message;
    });
  }

  @SubscribeMessage(ChatClientEvent.MessageDelete)
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: DeleteChatMessageEventDto,
  ) {
    return this.runSocketAction(async () => {
      const message = await this.chatService.deleteMessage(
        client.data.userId,
        payload.messageId,
      );
      this.publishMessageDeleted(message.conversationId, message);
      return message;
    });
  }

  @SubscribeMessage(ChatClientEvent.TypingStarted)
  async handleTypingStarted(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    return this.broadcastTyping(client, payload.conversationId, 'typing.started');
  }

  @SubscribeMessage(ChatClientEvent.TypingStopped)
  async handleTypingStopped(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ConversationRoomDto,
  ) {
    return this.broadcastTyping(client, payload.conversationId, 'typing.stopped');
  }

  @SubscribeMessage(ChatClientEvent.ConversationRead)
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

  publishMessage(conversationId: string, message: ChatMessagePayload) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.MessageCreated, message);
  }

  publishMessageUpdated(conversationId: string, message: ChatMessagePayload) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.MessageUpdated, message);
  }

  publishMessageDeleted(conversationId: string, message: DeletedChatMessagePayload) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.MessageDeleted, message);
  }

  publishReadState(
    conversationId: string,
    readState: ChatReadStatePayload & { userId: string },
  ) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.ConversationRead, readState);
  }

  private async broadcastTyping(
    client: AuthenticatedSocket,
    conversationId: string,
    event: typeof ChatServerEvent.TypingStarted | typeof ChatServerEvent.TypingStopped,
  ) {
    return this.runSocketAction(async () => {
      await this.chatService.assertConversationParticipant(client.data.userId, conversationId);
      const payload: ChatTypingPayload = {
        conversationId,
        userId: client.data.userId,
      };
      client.to(this.roomName(conversationId)).emit(event, payload);
      return { conversationId };
    });
  }

  private async authenticate(client: Socket) {
    const accessToken = this.getAccessToken(client);
    if (!accessToken) {
      throw new Error('Missing access token');
    }

    const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(accessToken, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('Invalid access token payload');
    }

    (client as AuthenticatedSocket).data.userId = payload.sub;
  }

  private getAccessToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.accessToken;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const cookie = client.handshake.headers.cookie
      ?.split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith('access_token='));

    if (!cookie) {
      return null;
    }

    try {
      return decodeURIComponent(cookie.slice('access_token='.length));
    } catch {
      return null;
    }
  }

  private async runSocketAction<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) {
        throw new WsException({
          statusCode: error.getStatus(),
          message: error.message,
        });
      }

      throw error;
    }
  }

  private roomName(conversationId: string) {
    return `conversation:${conversationId}`;
  }
}
