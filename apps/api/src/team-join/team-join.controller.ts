import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { TeamJoinService } from './team-join.service';
import { CreateTeamJoinDto } from './dto/create-team-join.dto';
import { UpdateTeamJoinDto } from './dto/update-team-join.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { UserRoundIcon } from 'lucide-react';
import { AccessTokenPayload } from '../auth/jwt.strategy';

@Controller('/team/:teamId/team-join')
@UseGuards(JwtAuthGuard)
export class TeamJoinController {
  constructor(private readonly teamJoinService: TeamJoinService) {}

  @Post()
  create( @Param('teamId') teamId: string,@Req() request:Request & { user: AccessTokenPayload }) {
    return this.teamJoinService.create( teamId, request.user.sub);
  }
//add status pending or 
  @Get()
  findAll(@Param("teamId") teamId: string, @Req() request:Request & { user: AccessTokenPayload }) {
    
    return this.teamJoinService.findAll(teamId, request.user.sub);
  }

  @Patch('cancel')
  cancelRequest(@Param('teamId') teamId: string, @Req() request:Request & { user: AccessTokenPayload }){
    return this.teamJoinService.cancelRequest(teamId, request.user.sub);
  }
// we ganna delete request  called team can create member we should get teamId and user id to find request
//teamId: string, actorId: string, invitationId: string, userId: string
  @Patch(':id/accept')
  update(@Param('id') id: string,@Param('teamId') teamId: string, @Req() request:Request & { user: AccessTokenPayload }) {
    return this.teamJoinService.acceptJoin(id,teamId, request.user.sub);
  }

  @Patch(':id/reject')
  reject(@Param('id') inviteeId: string,  @Param('teamId') teamId: string, @Req() request:Request & { user: AccessTokenPayload }) {
    return this.teamJoinService.rejectRequest(teamId, inviteeId, request.user.sub); //we should change status for to keep user admins knows and 
  }
  
}



