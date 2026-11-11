import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
