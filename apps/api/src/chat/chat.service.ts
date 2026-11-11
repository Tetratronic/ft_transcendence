import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MessageType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatListQueryDto } from './dto/chat-list-query.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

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
}
