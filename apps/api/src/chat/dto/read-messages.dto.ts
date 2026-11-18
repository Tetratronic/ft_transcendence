import { IsOptional, IsString } from 'class-validator';

export class ReadMessagesDto {
  @IsOptional()
  @IsString()
  lastReadMessageId?: string;
}
