/// <reference types="jest" />

import { ForbiddenException } from '@nestjs/common';
import { FriendshipStatus, MessageType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatService } from './chat.service';

describe('ChatService message history', () => {
  const prisma = {
    conversationParticipant: {
      findFirst: jest.fn(),
    },
    conversation: { findUnique: jest.fn() },
    message: {
      findMany: jest.fn(),
    },
  } as unknown as PrismaService;
  const service = new ChatService(prisma);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(prisma.conversationParticipant.findFirst).mockResolvedValue({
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

  describe('ChatService authorization', () => {
    const prisma = {
      user: { findUnique: jest.fn() },
      friendship: { findFirst: jest.fn() },
      block: { findFirst: jest.fn() },
      conversation: { findFirst: jest.fn(), create: jest.fn(), findUnique: jest.fn() },
      conversationParticipant: { findFirst: jest.fn() },
      message: { create: jest.fn() },
    } as unknown as PrismaService;
    const service = new ChatService(prisma);

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('rejects participants who have left a conversation', async () => {
      jest.mocked(prisma.conversationParticipant.findFirst).mockResolvedValue(null);
      jest.mocked(prisma.conversation.findUnique).mockResolvedValue({ id: 'conversation-1' } as never);

      await expect(
        service.assertConversationParticipant('user-1', 'conversation-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.conversationParticipant.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { conversationId: 'conversation-1', userId: 'user-1', leftAt: null },
        }),
      );
    });

    it('prevents starting a direct conversation when either user has blocked the other', async () => {
      jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'user-2' } as never);
      jest.mocked(prisma.friendship.findFirst).mockResolvedValue({ id: 'friendship-1' } as never);
      jest.mocked(prisma.block.findFirst).mockResolvedValue({ id: 'block-1' } as never);

      await expect(
        service.createDirectConversation('user-1', 'user-2'),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.block.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { blockerId: 'user-1', blockedId: 'user-2' },
              { blockerId: 'user-2', blockedId: 'user-1' },
            ],
          },
        }),
      );
      expect(prisma.conversation.create).not.toHaveBeenCalled();
    });

    it('requires an accepted friendship in either direction before creating a conversation', async () => {
      jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'user-2' } as never);
      jest.mocked(prisma.friendship.findFirst).mockResolvedValue(null);

      await expect(
        service.createDirectConversation('user-1', 'user-2'),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.friendship.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: FriendshipStatus.ACCEPTED,
            OR: [
              { requesterId: 'user-1', addresseeId: 'user-2' },
              { requesterId: 'user-2', addresseeId: 'user-1' },
            ],
          },
        }),
      );
      expect(prisma.conversation.create).not.toHaveBeenCalled();
    });

    it('creates a direct conversation for accepted friends', async () => {
      jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'user-2' } as never);
      jest.mocked(prisma.friendship.findFirst).mockResolvedValue({ id: 'friendship-1' } as never);
      jest.mocked(prisma.block.findFirst).mockResolvedValue(null);
      jest.mocked(prisma.conversation.findFirst).mockResolvedValue(null);
      jest.mocked(prisma.conversation.create).mockResolvedValue({ id: 'conversation-1' } as never);

      await expect(
        service.createDirectConversation('user-1', 'user-2'),
      ).resolves.toEqual({ id: 'conversation-1' });
    });

    it('prevents sending direct messages when either participant has blocked the other', async () => {
      jest.mocked(prisma.conversationParticipant.findFirst)
        .mockResolvedValueOnce({ id: 'participant-1' } as never)
        .mockResolvedValueOnce({ userId: 'user-2' } as never);
      jest.mocked(prisma.conversation.findUnique).mockResolvedValue({ type: 'DIRECT' } as never);
      jest.mocked(prisma.block.findFirst).mockResolvedValue({ id: 'block-1' } as never);

      await expect(
        service.sendMessage('user-1', 'conversation-1', {
          content: 'hello',
          type: MessageType.TEXT,
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.message.create).not.toHaveBeenCalled();
    });
  });
});
