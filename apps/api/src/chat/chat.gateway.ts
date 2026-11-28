import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WsException,
} from '@nestjs/websockets';
import { HttpException } from '@nestjs/common';
import { SocketGateway, type AuthenticatedSocket } from '../websocket/websocket.gateway';
import { websocketOptions } from '../websocket/websocket.options';
import { ChatService } from './chat.service';
import { ChatClientEvent, ChatServerEvent } from './chat.types';
import type { ChatMessagePayload, ChatReadStatePayload } from './chat.types';
import { ZodError, ZodType } from 'zod';
import {
  conversationRoomSchema,
  readChatConversationEventSchema,
  sendChatMessageEventSchema,
} from './dto/chat-events.schema';

@WebSocketGateway(websocketOptions)
export class ChatGateway implements OnGatewayConnection {
  constructor(
    private readonly chatService: ChatService,
    private readonly sockets: SocketGateway,
  ) {}

  handleConnection(client: AuthenticatedSocket) {
    client.emit(ChatServerEvent.Connected, { userId: client.data.userId });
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
    this.sockets.emitToRoom(
      this.roomName(conversationId),
      ChatServerEvent.MessageCreated,
      message,
    );
  }

  publishReadState(
    conversationId: string,
    readState: ChatReadStatePayload & { userId: string },
  ) {
    this.sockets.emitToRoom(
      this.roomName(conversationId),
      ChatServerEvent.ConversationRead,
      readState,
    );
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
