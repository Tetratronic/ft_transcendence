import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { EditMessageDto } from './edit-message.dto';
import { SendMessageDto } from './send-message.dto';

export class ConversationRoomDto {
  @IsString()
  @IsNotEmpty()
  conversationId!: string;
}

export class SendChatMessageEventDto extends SendMessageDto {
  @IsString()
  @IsNotEmpty()
  conversationId!: string;
}

export class ReadChatConversationEventDto extends ConversationRoomDto {
  @IsOptional()
  @IsString()
  lastReadMessageId?: string;
}

export class EditChatMessageEventDto extends EditMessageDto {
  @IsString()
  @IsNotEmpty()
  messageId!: string;
}

export class DeleteChatMessageEventDto {
  @IsString()
  @IsNotEmpty()
  messageId!: string;
}
