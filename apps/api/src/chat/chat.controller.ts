import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { ChatService } from './chat.service';
import { ChatListQueryDto } from './dto/chat-list-query.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ReadMessagesDto } from './dto/read-messages.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { ChatGateway } from './chat.gateway';
import { EditMessageDto } from './dto/edit-message.dto';

interface AuthenticatedRequest extends ExpressRequest {
  user: AccessTokenPayload;
}

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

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
    const message = await this.chatService.sendMessage(req.user.sub, conversationId, dto);
    this.chatGateway.publishMessage(conversationId, message);
    return message;
  }

  @Patch('messages/:messageId')
  async editMessage(
    @Request() req: AuthenticatedRequest,
    @Param('messageId') messageId: string,
    @Body() dto: EditMessageDto,
  ) {
    const message = await this.chatService.editMessage(req.user.sub, messageId, dto.content);
    this.chatGateway.publishMessageUpdated(message.conversationId, message);
    return message;
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Request() req: AuthenticatedRequest,
    @Param('messageId') messageId: string,
  ) {
    const message = await this.chatService.deleteMessage(req.user.sub, messageId);
    this.chatGateway.publishMessageDeleted(message.conversationId, message);
    return message;
  }

  @Post('conversations/:conversationId/read')
  async markConversationAsRead(
    @Request() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Body() dto: ReadMessagesDto,
  ) {
    const readState = await this.chatService.markConversationAsRead(
      req.user.sub,
      conversationId,
      dto.lastReadMessageId,
    );
    this.chatGateway.publishReadState(conversationId, {
      userId: req.user.sub,
      ...readState,
    });
    return readState;
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req: AuthenticatedRequest) {
    return this.chatService.getUnreadCount(req.user.sub);
  }
}
