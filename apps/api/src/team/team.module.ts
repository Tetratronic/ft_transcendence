import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { TeamService } from './team.service';
import { TeamController } from './team.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [TeamController],
  providers: [TeamService],
})
export class TeamModule {}
