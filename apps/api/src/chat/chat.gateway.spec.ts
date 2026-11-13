/// <reference types="jest" />

import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { MessageType } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

describe('ChatGateway', () => {
  const chatService = {
    assertConversationParticipant: jest.fn(),
    sendMessage: jest.fn(),
  };
  const jwtService = {} as JwtService;
  const configService = {} as ConfigService;
  const roomEmitter = { emit: jest.fn() };
  const server = {
    to: jest.fn().mockReturnValue(roomEmitter),
  } as unknown as Server;
  const client = {
    data: { userId: 'user-1' },
    join: jest.fn(),
    emit: jest.fn(),
  } as unknown as Socket & { data: { userId: string } };

  let gateway: ChatGateway;

  beforeEach(() => {
    jest.clearAllMocks();
    gateway = new ChatGateway(
      chatService as unknown as ChatService,
      jwtService,
      configService,
    );
    gateway.server = server;
  });

  it('only joins a conversation after participant access is validated', async () => {
    chatService.assertConversationParticipant.mockRejectedValue(
      new ForbiddenException('not a participant'),
    );

    await expect(
      gateway.handleJoinConversation(client, { conversationId: 'conversation-1' }),
    ).rejects.toBeInstanceOf(WsException);

    expect(client.join).not.toHaveBeenCalled();
  });

  it('persists a socket message through the service before broadcasting it', async () => {
    const message = { id: 'message-1', content: 'hello' };
    chatService.sendMessage.mockResolvedValue(message);

    await gateway.handleSendMessage(client, {
      conversationId: 'conversation-1',
      content: 'hello',
      type: MessageType.TEXT,
    });

    expect(chatService.sendMessage).toHaveBeenCalledWith('user-1', 'conversation-1', {
      content: 'hello',
      type: MessageType.TEXT,
    });
    expect(server.to).toHaveBeenCalledWith('conversation:conversation-1');
    expect(roomEmitter.emit).toHaveBeenCalledWith('message.created', message);
  });

  it('reports missing conversations as socket errors', async () => {
    chatService.assertConversationParticipant.mockRejectedValue(
      new NotFoundException('Conversation not found.'),
    );

    await expect(
      gateway.handleJoinConversation(client, { conversationId: 'missing' }),
    ).rejects.toBeInstanceOf(WsException);
  });
});
