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
}
