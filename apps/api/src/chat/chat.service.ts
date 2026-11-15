import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FriendshipStatus, MessageType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatListQueryDto } from './dto/chat-list-query.dto';
import { SendMessageDto } from './dto/send-message.dto';
import type { ChatConversationPage, ChatMessagePayload, ChatReadStatePayload, ChatUnreadSummary, DeletedChatMessagePayload } from './chat.types';

const directConversationInclude = {
  participants: {
    include: {
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  },
} satisfies Prisma.ConversationInclude;

const messageSenderInclude = {
  sender: {
    select: {
      id: true,
      username: true,
      profile: { select: { name: true, imageUrl: true } },
    },
  },
} satisfies Prisma.MessageInclude;

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async assertConversationParticipant(userId: string, conversationId: string): Promise<void> {
    const participant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, userId, leftAt: null },
      select: { id: true },
    });

    if (participant) {
      return;
    }

    const conversationExists = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true },
    });

    if (!conversationExists) {
      throw new NotFoundException('Conversation not found.');
    }

    throw new ForbiddenException('You are not a participant in this conversation.');
  }

  async createDirectConversation(userId: string, otherUserId: string) {
    if (userId === otherUserId) {
      throw new BadRequestException('You cannot start a conversation with yourself.');
    }

    const otherUser = await this.prisma.user.findUnique({
      where: { id: otherUserId },
      select: { id: true, username: true },
    });

    if (!otherUser) {
      throw new NotFoundException('User not found.');
    }

    const friendship = await this.prisma.friendship.findFirst({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [
          { requesterId: userId, addresseeId: otherUserId },
          { requesterId: otherUserId, addresseeId: userId },
        ],
      },
      select: { id: true },
    });

    if (!friendship) {
      throw new ForbiddenException('You must be friends with this user to start a conversation.');
    }

    await this.assertNotBlocked(userId, otherUserId);

    const [directUserLowId, directUserHighId] = [userId, otherUserId].sort();
    const duplicate = await this.prisma.conversation.findUnique({
      where: {
        directUserLowId_directUserHighId: {
          directUserLowId,
          directUserHighId,
        },
      },
      include: directConversationInclude,
    });

    if (duplicate) {
      return duplicate;
    }

    try {
      return await this.prisma.conversation.create({
        data: {
          type: 'DIRECT',
          createdById: userId,
          directUserLowId,
          directUserHighId,
          participants: {
            create: [{ userId }, { userId: otherUserId }],
          },
        },
        include: directConversationInclude,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const existingConversation = await this.prisma.conversation.findUnique({
          where: {
            directUserLowId_directUserHighId: {
              directUserLowId,
              directUserHighId,
            },
          },
          include: directConversationInclude,
        });

        if (existingConversation) {
          return existingConversation;
        }
      }

      throw error;
    }
  }

  async listConversations(userId: string, query: ChatListQueryDto): Promise<ChatConversationPage> {
    const pageSize = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const participants = await this.prisma.conversationParticipant.findMany({
      where: { userId, leftAt: null },
      take: pageSize + 1,
      skip: query.cursor ? 1 : 0,
      cursor: query.cursor
        ? {
            conversationId_userId: {
              conversationId: query.cursor,
              userId,
            },
          }
        : undefined,
      orderBy: [
        { conversation: { lastMessageAt: { sort: 'desc', nulls: 'last' } } },
        { joinedAt: 'desc' },
        { id: 'desc' },
      ],
      select: {
        id: true,
        conversationId: true,
        conversation: {
          select: {
            type: true,
            title: true,
            lastMessageAt: true,
            updatedAt: true,
            participants: {
              where: {
                userId: { not: userId },
                leftAt: null,
              },
              take: 1,
              select: {
                user: {
                  select: {
                    id: true,
                    username: true,
                    profile: {
                      select: {
                        name: true,
                        imageUrl: true,
                      },
                    },
                  },
                },
              },
            },
            messages: {
              where: { deletedAt: null },
              orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
              take: 1,
              select: {
                id: true,
                content: true,
                type: true,
                createdAt: true,
                senderId: true,
                sender: {
                  select: {
                    id: true,
                    username: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const hasMore = participants.length > pageSize;
    const page = hasMore ? participants.slice(0, pageSize) : participants;
    const unreadCounts = await this.getUnreadCounts(
      userId,
      page.map((participant) => participant.conversationId),
    );

    return {
      conversations: page.map((participant) => ({
        conversationId: participant.conversationId,
        type: participant.conversation.type,
        title: participant.conversation.title,
        lastMessageAt: participant.conversation.lastMessageAt,
        updatedAt: participant.conversation.updatedAt,
        unreadCount: unreadCounts.get(participant.conversationId) ?? 0,
        lastMessage: participant.conversation.messages[0] ?? null,
        participant: participant.conversation.participants[0]?.user ?? null,
      })),
      nextCursor: hasMore ? page[page.length - 1]?.conversationId ?? null : null,
      hasMore,
    };
  }

  async getConversationMessages(
    userId: string,
    conversationId: string,
    query: ChatListQueryDto,
  ) {
    await this.assertConversationParticipant(userId, conversationId);

    const pageSize = Math.min(Math.max(query.limit ?? 30, 1), 100);
    const cursorMessage = query.cursor
      ? await this.prisma.message.findFirst({
          where: { id: query.cursor, conversationId },
          select: { id: true, createdAt: true },
        })
      : null;

    if (query.cursor && !cursorMessage) {
      throw new NotFoundException('Message cursor not found in this conversation.');
    }

    const where: Prisma.MessageWhereInput = { conversationId };
    if (cursorMessage) {
      where.OR = [
        { createdAt: { lt: cursorMessage.createdAt } },
        {
          createdAt: cursorMessage.createdAt,
          id: { lt: cursorMessage.id },
        },
      ];
    }

    const messages = await this.prisma.message.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: pageSize + 1,
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        content: true,
        type: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        replyToMessageId: true,
        metadata: true,
        sender: {
          select: {
            id: true,
            username: true,
            profile: {
              select: {
                name: true,
                imageUrl: true,
              },
            },
          },
        },
        replyTo: {
          select: {
            id: true,
            content: true,
            senderId: true,
            deletedAt: true,
          },
        },
      },
    });

    const hasMore = messages.length > pageSize;
    const nextMessages = hasMore ? messages.slice(0, pageSize) : messages;
    const nextCursor = hasMore ? nextMessages[nextMessages.length - 1]?.id ?? null : null;

    return {
      conversationId,
      messages: nextMessages.reverse().map((message) => ({
        ...message,
        content: message.deletedAt ? null : message.content,
        metadata: message.deletedAt ? null : message.metadata,
        replyTo: message.replyTo
          ? {
              ...message.replyTo,
              content: message.replyTo.deletedAt ? null : message.replyTo.content,
            }
          : null,
      })),
      nextCursor,
      hasMore,
    };
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    dto: SendMessageDto,
  ): Promise<ChatMessagePayload> {
    const result = await this.sendMessageWithDelivery(userId, conversationId, dto);
    return result.message;
  }

  async sendMessageWithDelivery(
    userId: string,
    conversationId: string,
    dto: SendMessageDto,
  ): Promise<{ message: ChatMessagePayload; created: boolean }> {
    await this.assertConversationParticipant(userId, conversationId);

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { type: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    if (conversation.type === 'DIRECT') {
      const otherParticipant = await this.prisma.conversationParticipant.findFirst({
        where: {
          conversationId,
          userId: { not: userId },
          leftAt: null,
        },
        select: { userId: true },
      });

      if (!otherParticipant) {
        throw new ForbiddenException('The other participant is no longer in this conversation.');
      }

      await this.assertNotBlocked(userId, otherParticipant.userId);
    }

    const type = dto.type ?? MessageType.TEXT;
    const content = dto.content?.trim() || null;

    if (type === MessageType.TEXT && !content) {
      throw new BadRequestException('Message content cannot be empty.');
    }
    if (content && content.length > 5000) {
      throw new BadRequestException('Message content cannot exceed 5000 characters.');
    }

    const clientMessageId = dto.clientMessageId?.trim();
    if (dto.clientMessageId !== undefined && !clientMessageId) {
      throw new BadRequestException('Client message ID cannot be empty.');
    }
    if (clientMessageId && clientMessageId.length > 100) {
      throw new BadRequestException('Client message ID cannot exceed 100 characters.');
    }

    if (dto.replyToMessageId) {
      const replyTarget = await this.prisma.message.findFirst({
        where: { id: dto.replyToMessageId, conversationId, deletedAt: null },
        select: { id: true },
      });
      if (!replyTarget) {
        throw new NotFoundException('Reply target message not found in this conversation.');
      }
    }

    if (clientMessageId) {
      const existingMessage = await this.findMessageByClientId(
        conversationId,
        userId,
        clientMessageId,
      );
      if (existingMessage) {
        return { message: existingMessage, created: false };
      }
    }

    try {
      const message = await this.prisma.$transaction(async (tx) => {
        const createdMessage = await tx.message.create({
          data: {
            conversationId,
            senderId: userId,
            content,
            type,
            replyToMessageId: dto.replyToMessageId ?? null,
            clientMessageId,
            metadata: (dto.metadata as Prisma.InputJsonValue | undefined) ?? undefined,
          },
          include: messageSenderInclude,
        });

        await tx.conversation.update({
          where: { id: conversationId },
          data: { lastMessageAt: createdMessage.createdAt },
        });

        return createdMessage;
      });

      return { message, created: true };
    } catch (error) {
      if (
        clientMessageId &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingMessage = await this.findMessageByClientId(
          conversationId,
          userId,
          clientMessageId,
        );
        if (existingMessage) {
          return { message: existingMessage, created: false };
        }
      }

      throw error;
    }
  }

  private findMessageByClientId(
    conversationId: string,
    senderId: string,
    clientMessageId: string,
  ): Promise<ChatMessagePayload | null> {
    return this.prisma.message.findUnique({
      where: {
        conversationId_senderId_clientMessageId: {
          conversationId,
          senderId,
          clientMessageId,
        },
      },
      include: messageSenderInclude,
    });
  }

  async deleteMessage(userId: string, messageId: string): Promise<DeletedChatMessagePayload> {
    const message = await this.getMessageForMutation(userId, messageId);

    if (message.deletedAt) {
      throw new ConflictException('Message has already been deleted.');
    }

    const deletedAt = new Date();
    const result = await this.prisma.message.updateMany({
      where: {
        id: messageId,
        conversationId: message.conversationId,
        senderId: userId,
        deletedAt: null,
      },
      data: { deletedAt },
    });

    if (result.count !== 1) {
      throw new ConflictException('Message changed while it was being deleted.');
    }

    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      deletedAt,
    };
  }

  async markConversationAsRead(
    userId: string,
    conversationId: string,
    lastReadMessageId?: string,
  ): Promise<ChatReadStatePayload> {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: {
        id: true,
        leftAt: true,
        lastReadMessageId: true,
        lastReadMessage: { select: { id: true, createdAt: true } },
      },
    });

    if (!participant || participant.leftAt) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }

    const targetMessage = await this.prisma.message.findFirst({
      where: {
        conversationId,
        deletedAt: null,
        ...(lastReadMessageId ? { id: lastReadMessageId } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, createdAt: true },
    });

    const now = new Date();

    if (!targetMessage) {
      if (lastReadMessageId) {
        throw new NotFoundException('The selected message is not available in this conversation.');
      }
      await this.prisma.conversationParticipant.update({
        where: { id: participant.id },
        data: { lastSeenAt: now },
      });
      return {
        conversationId,
        readAt: now,
        readMessageId: participant.lastReadMessageId,
      };
    }

    const previous = participant.lastReadMessage;
    if (
      previous &&
      (targetMessage.createdAt < previous.createdAt ||
        (targetMessage.createdAt.getTime() === previous.createdAt.getTime() &&
          targetMessage.id < previous.id))
    ) {
      return {
        conversationId,
        readAt: now,
        readMessageId: participant.lastReadMessageId,
      };
    }

    const readMessageId = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.conversationParticipant.updateMany({
        where: {
          id: participant.id,
          lastReadMessageId: participant.lastReadMessageId,
        },
        data: { lastSeenAt: now, lastReadMessageId: targetMessage.id },
      });

      if (updated.count !== 1) {
        const current = await tx.conversationParticipant.findUnique({
          where: { id: participant.id },
          select: { lastReadMessageId: true },
        });
        return current?.lastReadMessageId ?? null;
      }

      const toMark = await tx.message.findMany({
        where: {
          conversationId,
          deletedAt: null,
          senderId: { not: userId },
          OR: [
            { createdAt: { lt: targetMessage.createdAt } },
            {
              createdAt: targetMessage.createdAt,
              id: { lte: targetMessage.id },
            },
          ],
          readStates: { none: { userId } },
        },
        select: { id: true },
      });

      if (toMark.length > 0) {
        await tx.messageReadState.createMany({
          data: toMark.map((m) => ({ messageId: m.id, userId, readAt: now })),
          skipDuplicates: true,
        });
      }

      return targetMessage.id;
    });

    return { conversationId, readAt: now, readMessageId };
  }

  async getUnreadCount(userId: string): Promise<ChatUnreadSummary> {
    const unreadCounts = await this.getUnreadCounts(userId);
    const conversations = [...unreadCounts].map(([conversationId, unreadCount]) => ({
      conversationId,
      unreadCount,
    }));

    return {
      totalUnread: conversations.reduce((sum, item) => sum + item.unreadCount, 0),
      conversations,
    };
  }

  private async getUnreadCounts(userId: string, conversationIds?: string[]) {
    if (conversationIds?.length === 0) {
      return new Map<string, number>();
    }

    const conversationFilter = conversationIds
      ? Prisma.sql`AND participant."conversationId" IN (${Prisma.join(conversationIds)})`
      : Prisma.empty;
    const rows = await this.prisma.$queryRaw<
      { conversationId: string; unreadCount: bigint }[]
    >(Prisma.sql`
      SELECT
        participant."conversationId" AS "conversationId",
        COUNT(message."id") AS "unreadCount"
      FROM "ConversationParticipant" AS participant
      LEFT JOIN "Message" AS last_read
        ON last_read."id" = participant."lastReadMessageId"
        AND last_read."conversationId" = participant."conversationId"
      LEFT JOIN "Message" AS message
        ON message."conversationId" = participant."conversationId"
        AND message."senderId" <> participant."userId"
        AND message."deletedAt" IS NULL
        AND (
          (
            last_read."id" IS NULL
            AND message."createdAt" > participant."joinedAt"
          )
          OR (
            last_read."id" IS NOT NULL
            AND (message."createdAt", message."id") >
              (last_read."createdAt", last_read."id")
          )
        )
      WHERE participant."userId" = ${userId}
        AND participant."leftAt" IS NULL
        ${conversationFilter}
      GROUP BY participant."conversationId"
    `);

    return new Map(rows.map((row) => [row.conversationId, Number(row.unreadCount)]));
  }

  private async assertNotBlocked(userId: string, otherUserId: string): Promise<void> {
    const block = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherUserId },
          { blockerId: otherUserId, blockedId: userId },
        ],
      },
      select: { id: true },
    });

    if (block) {
      throw new ForbiddenException('Chat is unavailable because one user has blocked the other.');
    }
  }

  private async getMessageForMutation(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        type: true,
        deletedAt: true,
      },
    });

    if (!message) {
      throw new NotFoundException('Message not found.');
    }

    await this.assertConversationParticipant(userId, message.conversationId);

    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only modify your own messages.');
    }

    return message;
  }
}
