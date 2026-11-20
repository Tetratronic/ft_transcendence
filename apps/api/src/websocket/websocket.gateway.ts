import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import type { AccessTokenPayload } from '../auth/jwt.strategy';
import { websocketOptions } from './websocket.options';

export type AuthenticatedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  { userId: string }
>;

@WebSocketGateway(websocketOptions)
export class SocketGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() private server!: Server;

  constructor(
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
    return client.join(`user:${client.data.userId}`);
  }

  notifyUser(userId: string, href?: string) {
    this.server.to(`user:${userId}`).emit('notifications.changed', href);
  }

  emitToRoom(room: string, event: string, payload: unknown) {
    this.server.to(room).emit(event, payload);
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

    client.data.userId = payload.sub;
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
}
