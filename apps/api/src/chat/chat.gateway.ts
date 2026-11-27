import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { ChatService } from './chat.service';
import { ChatClientEvent, ChatServerEvent } from './chat.types';
import type { ChatMessagePayload, ChatReadStatePayload } from './chat.types';
import { ZodError, ZodType } from 'zod';
import {
  conversationRoomSchema,
  readChatConversationEventSchema,
  sendChatMessageEventSchema,
} from './dto/chat-events.schema';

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
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly onlineSocketsByUserId = new Map<string, Set<string>>();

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
    const userId = client.data.userId;
    let sockets = this.onlineSocketsByUserId.get(userId);
    const becameOnline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set<string>();
      this.onlineSocketsByUserId.set(userId, sockets);
    }
    sockets.add(client.id);

    client.emit(ChatServerEvent.Connected, { userId });
    client.emit(ChatServerEvent.PresenceSnapshot, {
      onlineUserIds: [...this.onlineSocketsByUserId.keys()],
    });

    if (becameOnline) {
      client.broadcast.emit(ChatServerEvent.PresenceUpdated, {
        userId,
        online: true,
      });
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) {
      return;
    }

    const sockets = this.onlineSocketsByUserId.get(userId);
    if (!sockets) {
      return;
    }

    sockets.delete(client.id);
    if (sockets.size === 0) {
      this.onlineSocketsByUserId.delete(userId);
      this.server.emit(ChatServerEvent.PresenceUpdated, {
        userId,
        online: false,
      });
    }
  }

  @SubscribeMessage(ChatClientEvent.ConversationJoin)
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.runSocketAction(async () => {
      const validated = this.parsePayload(conversationRoomSchema, payload);
      await this.chatService.assertConversationParticipant(
        client.data.userId,
        validated.conversationId,
      );
      await client.join(this.roomName(validated.conversationId));

      const result = { conversationId: validated.conversationId };
      client.emit(ChatServerEvent.ConversationJoined, result);
      return result;
    });
  }

  @SubscribeMessage(ChatClientEvent.ConversationLeave)
  async handleLeaveConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.runSocketAction(async () => {
      const validated = this.parsePayload(conversationRoomSchema, payload);
      await client.leave(this.roomName(validated.conversationId));
      const result = { conversationId: validated.conversationId };
      client.emit(ChatServerEvent.ConversationLeft, result);
      return result;
    });
  }

  @SubscribeMessage(ChatClientEvent.MessageSend)
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.runSocketAction(async () => {
      const { conversationId, ...messageDto } = this.parsePayload(
        sendChatMessageEventSchema,
        payload,
      );
      const result = await this.chatService.sendMessageWithDelivery(
        client.data.userId,
        conversationId,
        messageDto,
      );
      if (result.created) {
        this.publishMessage(conversationId, result.message);
      }
      return result.message;
    });
  }

  @SubscribeMessage(ChatClientEvent.ConversationRead)
  async handleConversationRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.runSocketAction(async () => {
      const validated = this.parsePayload(readChatConversationEventSchema, payload);
      const readState = await this.chatService.markConversationAsRead(
        client.data.userId,
        validated.conversationId,
        validated.lastReadMessageId,
      );
      this.publishReadState(validated.conversationId, {
        userId: client.data.userId,
        ...readState,
      });
      return readState;
    });
  }

  publishMessage(conversationId: string, message: ChatMessagePayload) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.MessageCreated, message);
  }

  publishReadState(
    conversationId: string,
    readState: ChatReadStatePayload & { userId: string },
  ) {
    this.server.to(this.roomName(conversationId)).emit(ChatServerEvent.ConversationRead, readState);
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
      if (error instanceof ZodError) {
        throw new WsException({
          statusCode: 400,
          message: 'Invalid chat event payload.',
          issues: error.issues,
        });
      }
      if (error instanceof HttpException) {
        throw new WsException({
          statusCode: error.getStatus(),
          message: error.message,
        });
      }

      throw error;
    }
  }

  private parsePayload<T>(schema: ZodType<T>, payload: unknown): T {
    return schema.parse(payload);
  }

  private roomName(conversationId: string) {
    return `conversation:${conversationId}`;
  }
}
