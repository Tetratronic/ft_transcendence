import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { ChatService } from './chat.service';
import { ChatListQueryDto } from './dto/chat-list-query.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ReadMessagesDto } from './dto/read-messages.dto';
import { SendMessageDto } from './dto/send-message.dto';

interface AuthenticatedRequest extends ExpressRequest {
  user: AccessTokenPayload;
}

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  async listConversations(
    @Request() req: AuthenticatedRequest,
    @Query() query: ChatListQueryDto,
  ) {
    return this.chatService.listConversations(req.user.sub, query);
  }

  @Post('conversations')
  async createConversation(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateConversationDto,
  ) {
    return this.chatService.createDirectConversation(req.user.sub, dto.otherUserId);
  }

  @Get('conversations/:conversationId/messages')
  async getConversationMessages(
    @Request() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Query() query: ChatListQueryDto,
  ) {
    return this.chatService.getConversationMessages(req.user.sub, conversationId, query);
  }

  @Post('conversations/:conversationId/messages')
  async sendMessage(
    @Request() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.chatService.sendMessage(req.user.sub, conversationId, dto);
  }

  @Post('conversations/:conversationId/read')
  async markConversationAsRead(
    @Request() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Body() dto: ReadMessagesDto,
  ) {
    return this.chatService.markConversationAsRead(req.user.sub, conversationId, dto.lastReadMessageId);
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req: AuthenticatedRequest) {
    return this.chatService.getUnreadCount(req.user.sub);
  }
}
