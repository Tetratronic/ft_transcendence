import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { TeamService } from './team.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';



// POST	/teams	Create a team (creator becomes owner automatically) \//
// GET	/teams	List all teams (paginated) \//
// GET	/teams/:id	Get one team's details \//
// GET	/teams/:id/members	List members of a team
// POST	/teams/:id/join	Join a team
// POST	/teams/:id/leave	Leave a team
// PATCH	/teams/:id	Update team (admins only)
// DELETE	/teams/:id	Delete team (admins only)
// team table -> id, name, description, owner_id, created_at, updated_at, admin, owner_id, members,urlIMage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            
// team members table -> id, team_id, role, user_id, 
// user array teams -> role id 
// update 
// delete
// create


	@Controller('team')
	export class TeamController {
	constructor(private readonly teamService: TeamService) {}

	@UseGuards(JwtAuthGuard)
	@Post('create')
	create(@Body() createTeamDto: CreateTeamDto, @Req() request: Request &{user: AccessTokenPayload}) {
	console.log("create team post ") 
	return this.teamService.create(createTeamDto, request.user.sub);
	}

	// @UseGuards(JwtAuthGuard)
	@Get('status')
	async findTeam(@Param('status') status: boolean){
		try{
			console.log("change status")
			return await this.teamService.findTeams( status);
		}
		catch(error){
			return {message: 'Error in find team status', error}
		}
	}

	@Get('all')
	findAll() {
		console.log("get all team ")
		return this.teamService.findAll();
	}

	
	@Get(':id/members')
	async findTeamMembers(@Param('id') id:string){
		try {
			console.log("get members of team id ");
			return await this.teamService.findTeamMembers(id);      
		} catch (error) {
			return {message: "team not found"}
	}

	}
	
  	@UseGuards(JwtAuthGuard)
	@Post(':id/join')
	async joinTeam(@Param(':id') id:string, @Req() request: Request &{user: AccessTokenPayload}){
    try{
		console.log(":id/join post  ")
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
