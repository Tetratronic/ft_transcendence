/// <reference types="jest" />

import { MessageType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatService } from './chat.service';

describe('ChatService message history', () => {
  const prisma = {
    conversationParticipant: {
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
    },
  } as unknown as PrismaService;
  const service = new ChatService(prisma);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(prisma.conversationParticipant.findUnique).mockResolvedValue({
      leftAt: null,
    } as never);
  });

  it('returns deleted messages as content-free tombstones and hides deleted reply content', async () => {
    const deletedAt = new Date('2026-11-13T00:00:00.000Z');
    const deletedMessage = {
      id: 'deleted-message',
      conversationId: 'conversation-1',
      senderId: 'user-2',
      content: 'removed content',
      metadata: { private: true },
      type: MessageType.TEXT,
      createdAt: new Date('2026-11-12T00:00:00.000Z'),
      updatedAt: deletedAt,
      editedAt: null,
      deletedAt,
      replyToMessageId: null,
      sender: { id: 'user-2', username: 'other', profile: null },
      replyTo: null,
    };
    const replyingMessage = {
      ...deletedMessage,
      id: 'reply-message',
      senderId: 'user-1',
      content: 'reply',
      metadata: null,
      deletedAt: null,
      replyToMessageId: deletedMessage.id,
      replyTo: {
        id: deletedMessage.id,
        content: deletedMessage.content,
        senderId: deletedMessage.senderId,
        deletedAt,
      },
    };
    jest
      .mocked(prisma.message.findMany)
      .mockResolvedValue([replyingMessage, deletedMessage] as never);

    const result = await service.getConversationMessages('user-1', 'conversation-1', {
      limit: 20,
    });

    expect(result.messages).toEqual([
      expect.objectContaining({
        id: deletedMessage.id,
        content: null,
        metadata: null,
        deletedAt,
      }),
      expect.objectContaining({
        id: replyingMessage.id,
        content: 'reply',
        replyTo: expect.objectContaining({
          id: deletedMessage.id,
          content: null,
          deletedAt,
        }),
      }),
    ]);
  });

  it('uses a soft-deleted message id as a pagination cursor', async () => {
    jest.mocked(prisma.message.findMany).mockResolvedValue([] as never);

    const result = await service.getConversationMessages('user-1', 'conversation-1', {
      limit: 20,
      cursor: 'soft-deleted-cursor',
    });

    expect(prisma.message.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId: 'conversation-1' },
        cursor: { id: 'soft-deleted-cursor' },
        skip: 1,
      }),
    );
    expect(result).toEqual({
      conversationId: 'conversation-1',
      messages: [],
      nextCursor: null,
      hasMore: false,
    });
  });
});
