import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { TeamService } from './team.service';
import { CreateTeamDto } from './dto/create-team.dto';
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
			return this.teamService.create(createTeamDto, request.user?.sub);

		}
		catch(Error){
			return (Error);
		}
	}

	@UseGuards(JwtAuthGuard)
	@Get('status')
	async findTeam(@Query('status') status: boolean){
		try{
			 console.log("get  status")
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
	
	@Get(':id/members')
	async findTeamMembers(@Param('id') id:string){
		try {
			// console.log("get members of team id ");
			return await this.teamService.findTeamMembers(id);      
		} catch (error) {
			return {message: "Team not found"}
	}

	}
	
  	@UseGuards(JwtAuthGuard)
	@Post(':id/join')
	async joinTeam(@Param(':id') id:string, @Req() request: Request &{user: AccessTokenPayload}){
    try{
		// console.log(":id/join post  ")
    	return await  this.teamService.joinTeam(request.user.sub, id);
    }
    catch(error){
    	return {message: "error in the join Team ", error
		}
    }

	}


  	@UseGuards(JwtAuthGuard)
	@Post(':id/leave')
  	async LeaveTeam(@Param(':id') id:string, @Req() request:Request &{user: AccessTokenPayload}){
		try{
			console.log("post : id/leave");
			return await this.teamService.LeaveTeam(request.user.sub, id);
		}
		catch(error){
			return {message: "Error in the leave Team ", error}
		}	
		
	}
	@Get(':id')
	async findOne(@Param('id') id: string) {
	try{
		console.log("team id ", id)
		console.log("get  team by id  ");
		return await this.teamService.findOne(id);
	}
	catch(error){
		return {message: "the Team not found "}
	}
	}

	@UseGuards(JwtAuthGuard)
	@Patch(':id')
	async update(@Param('id') id: string, @Body() updateTeamDto: UpdateTeamDto, @Req() request: Request &{ user: AccessTokenPayload}) {
	try{
		console.log("update team by id");
		return await this.teamService.update(id, updateTeamDto, request.user.sub);
	}
		catch(error){
			return {message: "the Team is not found"};
	}
	}

	@Delete(':id')
	async remove(@Param('id') id: string) {
		console.log("remove team by id ");
		try{
			return await  this.teamService.remove(id);

		}
		catch(error){
			return {message: "the Team was not found"}
		}
	}

}
