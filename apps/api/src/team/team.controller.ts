import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { TeamService } from './team.service';
import { changeStatusDto, CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { UseInterceptors } from '@nestjs/common';





	@Controller('team')
	
	export class TeamController {
	constructor(private readonly teamService: TeamService) {}
	@UseGuards(JwtAuthGuard)
	@Post('create')
	create(@Body() createTeamDto: CreateTeamDto, @Req() request: Request &{user: AccessTokenPayload}) {
		try{
			console.log("ffuckdieea")
			return this.teamService.create(createTeamDto, request.user?.sub);

		}
		catch(Error){
			return (Error);
		}
	}

	

	@Get('status')
	async findTeam(@Query('status') status: boolean){
		try{
			
			return await this.teamService.findTeams( status);
		}
		catch(error){
			return {message: 'Error in find team status', error}
		}
	}
	
	@Get('all')
	findAll() {
		
		return this.teamService.findAll();
	}
	
	@Get("search")
  	async search(@Query('name') name: string) {
    try{
		
      return await this.teamService.search(name)
      
    }
    catch(error){
      return {message: "team  not found"}
    }
  }
  	@UseGuards(JwtAuthGuard)
	@Patch(':teamId/:userId/owner')
	async changeStatus(@Param('teamId') teamId: string, @Param('userId') userId:string, @Req() request: Request &{user: AccessTokenPayload}, @Body() status: changeStatusDto ){
		
		return this.teamService.changeOwnerShipOfTheTeam(teamId, request.user.sub, userId, status.status );
	}
	
	@Get(':slug')
	async findOne(@Param('slug') slug: string) {
	try{
			console.log("get team by id")
		return await this.teamService.findOne(slug);
	}
	catch(error){
		return {message: "the Team not found "}
	}
	}
	
	@Get(':id/members')
	async findTeamMembers(@Param('id') id:string){
		try {
		
			return await this.teamService.findTeamMembers(id);      
		} catch (error) {
			return {message: "Team not found"}
	}

	}
	@UseGuards(JwtAuthGuard)
	@Patch(':id')
	async update(@Param('id') id: string, @Body() updateTeamDto: UpdateTeamDto, @Req() request: Request &{ user: AccessTokenPayload}) {
	try{
		
		return await this.teamService.update(id, updateTeamDto, request.user.sub);
	}
		catch(error){
			return {message: "the Team is not found"};
	}
	}
	
	@UseGuards(JwtAuthGuard)
	@Delete(':id/member/:userId')
	async removeMember(@Param('id') id: string, @Param('userId') userId: string , @Req() request: Request &{ user: AccessTokenPayload}){

		return this.teamService.removeMember(userId, id, request.user.sub);		

	}
	
	@Delete(':id')
	async remove(@Param('id') id: string) {
		
		try{
			return await  this.teamService.remove(id);

		}
		catch(error){
			return {message: "the Team was not found"}
		}
	}
	@UseGuards(JwtAuthGuard)
	@Post(':id/leave')
	async leaveTeam(@Param('id') id: string,  @Req() request: Request &{ user: AccessTokenPayload}){
		
		return this.teamService.leaveTeam(id, request.user.sub);
	}

}
