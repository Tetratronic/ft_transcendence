import { Module } from '@nestjs/common';
import { WebsocketModule } from '../../websocket/websocket.module';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';

@Module({
    imports: [WebsocketModule],
    controllers: [AdminUsersController],
    providers: [AdminUsersService],
})
export class AdminUsersModule {}
