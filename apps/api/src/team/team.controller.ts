import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TeamService } from './team.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';


// POST	/teams	Create a team (creator becomes owner automatically)
// GET	/teams	List all teams (paginated)
// GET	/teams/:id	Get one team's details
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

  @Post()
  create(@Body() createTeamDto: CreateTeamDto) {
    return this.teamService.create(createTeamDto);
  }

  @Get()
  findAll() {
    return this.teamService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.teamService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateTeamDto: UpdateTeamDto) {
    return this.teamService.update(+id, updateTeamDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.teamService.remove(+id);
  }
}
