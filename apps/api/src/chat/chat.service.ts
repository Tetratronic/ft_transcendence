import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MessageType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatListQueryDto } from './dto/chat-list-query.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async assertConversationParticipant(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        participants: {
          select: { userId: true },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    if (!conversation.participants.some((participant) => participant.userId === userId)) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }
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

    const existingConversation = await this.prisma.conversation.findMany({
      where: {
        type: 'DIRECT',
        participants: {
          some: { userId },
        },
      },
      include: {
        participants: true,
      },
    });

    const duplicate = existingConversation.find(
      (conversation) =>
        conversation.participants.length === 2 &&
        conversation.participants.some((participant) => participant.userId === otherUserId),
    );

    if (duplicate) {
      throw new ConflictException('A direct conversation already exists with this user.');
    }

    return this.prisma.conversation.create({
      data: {
        type: 'DIRECT',
        createdById: userId,
        participants: {
          create: [{ userId }, { userId: otherUserId }],
        },
      },
      include: {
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
      },
    });
  }

  async listConversations(userId: string, query: ChatListQueryDto) {
    const conversations = await this.prisma.conversationParticipant.findMany({
      where: { userId },
      take: query.limit,
      orderBy: [{ conversation: { lastMessageAt: 'desc' } }, { joinedAt: 'desc' }],
      include: {
        conversation: {
          include: {
            participants: {
              include: {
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
              orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
              take: 1,
              include: {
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

    return Promise.all(
      conversations.map(async (participant) => {
        const otherParticipant = participant.conversation.participants.find(
          (item) => item.userId !== userId,
        );
        const lastMessage = participant.conversation.messages[0] ?? null;
        const unreadCount = participant.lastSeenAt
          ? await this.prisma.message.count({
              where: {
                conversationId: participant.conversationId,
                createdAt: {
                  gt: participant.lastSeenAt,
                },
                deletedAt: null,
              },
            })
          : await this.prisma.message.count({
              where: {
                conversationId: participant.conversationId,
                deletedAt: null,
              },
            });

        return {
          conversationId: participant.conversationId,
          type: participant.conversation.type,
          title: participant.conversation.title,
          lastMessageAt: participant.conversation.lastMessageAt,
          updatedAt: participant.conversation.updatedAt,
          unreadCount,
          lastMessage,
          participant: otherParticipant?.user ?? null,
        };
      }),
    );
  }

  async getConversationMessages(
    userId: string,
    conversationId: string,
    query: ChatListQueryDto,
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    const isParticipant = conversation.participants.some((participant) => participant.userId === userId);
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }

    const pageSize = query.limit;
    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
        deletedAt: null,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: pageSize + 1,
      skip: query.cursor ? 1 : 0,
      cursor: query.cursor ? { id: query.cursor } : undefined,
      include: {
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
      },
    });

    const hasMore = messages.length > pageSize;
    const nextMessages = hasMore ? messages.slice(0, pageSize) : messages;
    const nextCursor = hasMore ? nextMessages[nextMessages.length - 1]?.id ?? null : null;

    return {
      conversationId,
      messages: nextMessages.reverse(),
      nextCursor,
      hasMore,
    };
  }

  async sendMessage(userId: string, conversationId: string, dto: SendMessageDto) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    if (!conversation.participants.some((participant) => participant.userId === userId)) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }

    if (dto.replyToMessageId) {
      const replyMessage = await this.prisma.message.findFirst({
        where: {
          id: dto.replyToMessageId,
          conversationId,
        },
      });

      if (!replyMessage) {
        throw new NotFoundException('Reply target message not found in this conversation.');
      }
    }

    if (dto.type === MessageType.TEXT && (!dto.content || dto.content.trim().length === 0)) {
      throw new BadRequestException('Message content cannot be empty.');
    }

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        content: dto.content ?? null,
        type: dto.type ?? MessageType.TEXT,
        replyToMessageId: dto.replyToMessageId ?? null,
        metadata: (dto.metadata as Prisma.InputJsonValue | undefined) ?? undefined,
      },
      include: {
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
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: message.createdAt,
      },
    });

    return message;
  }

  async markConversationAsRead(userId: string, conversationId: string, lastReadMessageId?: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    const participant = conversation.participants.find((item) => item.userId === userId);
    if (!participant) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }

    const latestMessage = await this.prisma.message.findFirst({
      where: {
        conversationId,
        deletedAt: null,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const targetMessageId = lastReadMessageId ?? latestMessage?.id ?? null;

    if (!targetMessageId) {
      return {
        conversationId,
        readAt: new Date(),
        readMessageId: null,
      };
    }

    const targetMessage = await this.prisma.message.findFirst({
      where: {
        id: targetMessageId,
        conversationId,
        deletedAt: null,
      },
    });

    if (!targetMessage) {
      throw new NotFoundException('The selected message is not available in this conversation.');
    }

    await this.prisma.conversationParticipant.update({
      where: { id: participant.id },
      data: {
        lastSeenAt: new Date(),
        lastReadMessageId: targetMessage.id,
      },
    });

    const unreadMessages = await this.prisma.message.findMany({
      where: {
        conversationId,
        deletedAt: null,
        createdAt: { lte: targetMessage.createdAt },
      },
      select: { id: true },
    });

    for (const message of unreadMessages) {
      await this.prisma.messageReadState.upsert({
        where: {
          messageId_userId: {
            messageId: message.id,
            userId,
          },
        },
        create: {
          messageId: message.id,
          userId,
          readAt: new Date(),
        },
        update: {
          readAt: new Date(),
        },
      });
    }

    return {
      conversationId,
      readAt: new Date(),
      readMessageId: targetMessage.id,
    };
  }

  async getUnreadCount(userId: string) {
    const conversations = await this.prisma.conversationParticipant.findMany({
      where: { userId },
      include: {
        conversation: true,
      },
    });

    const results = await Promise.all(
      conversations.map(async (participant) => {
        const unreadCount = participant.lastSeenAt
          ? await this.prisma.message.count({
              where: {
                conversationId: participant.conversationId,
                createdAt: {
                  gt: participant.lastSeenAt,
                },
                deletedAt: null,
              },
            })
          : await this.prisma.message.count({
              where: {
                conversationId: participant.conversationId,
                deletedAt: null,
              },
            });

        return {
          conversationId: participant.conversationId,
          unreadCount,
        };
      }),
    );

    return {
      totalUnread: results.reduce((sum, item) => sum + item.unreadCount, 0),
      conversations: results,
    };
  }
}
