import { Module } from '@nestjs/common';
import { TeamJoinService } from './team-join.service';
import { TeamJoinController } from './team-join.controller';

@Module({
  controllers: [TeamJoinController],
  providers: [TeamJoinService],
})
export class TeamJoinModule {}
