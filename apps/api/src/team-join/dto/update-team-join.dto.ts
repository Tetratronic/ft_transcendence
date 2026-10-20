import { PartialType } from '@nestjs/swagger';
import { CreateTeamJoinDto } from './create-team-join.dto';
import { IsString } from 'class-validator';

export class UpdateTeamJoinDto  {
    @IsString()
    userId!: string;
}
