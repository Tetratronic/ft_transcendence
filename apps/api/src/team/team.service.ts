import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { PrismaService } from '../prisma/prisma.service'
import { NotFoundError } from 'rxjs';
import { Prisma, Role } from '@prisma/client';
import { AwardIcon } from 'lucide-react';
import { StringDecoder } from 'node:string_decoder';

@Injectable()
export class TeamService {
  constructor( private readonly prisma: PrismaService){}

    private async assertCanManage(
      teamId: string,
      actorId: string,
      db: Prisma.TransactionClient = this.prisma,
    ) {
     
      const actor = await db.teamMember.findFirst({
        where: { team_id: teamId, User_id: actorId, role: { in: [Role.OWNER, Role.ADMIN] } },
      });
   
      if (!actor) throw new ForbiddenException('Only team admins can do this');
    }
      private async checkIsTheOwner(
      teamId: string,
      actorId: string,
      db: Prisma.TransactionClient = this.prisma,
    ) {
      
      const actor = await db.teamMember.findFirst({
        where: { team_id: teamId, User_id: actorId, role: { in: [Role.OWNER] } },
      });
      
      if (!actor) throw new ForbiddenException('Only team owner can do this');
    }

  async create(createTeamDto: CreateTeamDto, user_id :string) {
   try{
    return await this.prisma.teams.create({
     data:{ name: createTeamDto.name,
            bio: createTeamDto.bio,
            imageUrl: createTeamDto.imageUrl,
            category: createTeamDto.category,
            country: createTeamDto.country,
            status: createTeamDto.status,
            ranking: createTeamDto.ranking,
            requirement : createTeamDto.requirement,
            website: createTeamDto.website, 
            discord: createTeamDto.discord,
            github: createTeamDto.github,
            tagline: createTeamDto.tagline,
            slug: createTeamDto.slug,
             Owner_id: user_id,
            
             member: {create:{
               role:   "OWNER",
               auth:{
                 connect:
                   {
                     id: user_id,
                   }
               }
             }}
      }
 
   })

 }
  catch(error){

      throw new ConflictException("Team name or slug already exists.")
  }
  
  }

  async  findAll() {
    return await this.prisma.teams.findMany( { orderBy: { created: 'desc' }, // newest first
  take: 10});
  }

 async  findOne(id: string) {
    const team = await this.prisma.teams.findUnique({where: {id: id}});
   
    if (!team){
       
      const slug  = await this.prisma.teams.findUnique({where: {slug: id}})

      if (!slug)
         throw new NotFoundException("team not found")
      
      return slug;
    }
    
    return team; 
  }

  async update(id: string, updateTeamDto: UpdateTeamDto, user_id: string) {
    const team = await this.prisma.teams.findUnique({ where: { id } });
    if (!team) throw new NotFoundException('Team not found');

    await this.assertCanManage(id, user_id);

    try{
      return await this.prisma.teams.update({
        where: { id },
        data: {
          name: updateTeamDto.name,
          bio: updateTeamDto.bio,
          imageUrl: updateTeamDto.imageUrl,
          category: updateTeamDto.category,
          country: updateTeamDto.country,
          status: updateTeamDto.status,
          requirement: updateTeamDto.requirement,
          ranking: updateTeamDto.ranking,
          website: updateTeamDto.website,
          discord: updateTeamDto.discord,
          github: updateTeamDto.github,
          tagline: updateTeamDto.tagline,
          slug: updateTeamDto.slug,
        },
      });

    }
    catch(error){
      throw new ConflictException("Team name or slug already exists.")
    }
  }

  async remove(id: string, actorId: string) {
    const team = await this.prisma.teams.findUnique({ where: { id } });
    if (!team) throw new NotFoundException('Team not found');

    await this.checkIsTheOwner(id, actorId);
    return await this.prisma.teams.delete({ where: { id } });
  }

async findTeamMembers(id: string) {

  const members = await this.prisma.teamMember.findMany({
    where: { team_id: id },
    select: {
      id: true,
      role: true,
      User_id: true,
      auth: {
        select: {
          username: true,
          profile: {
            select: {
              id: true,
              name: true,
              lastName: true,
              imageUrl: true,
            },
          },
        },
      },
    },
  });


  // flatten to match the frontend TeamMember type
  return members.map((m) => ({
    id: m.id,
    role: m.role,
    User_id: m.User_id,
    profileId: m.auth?.profile?.id ?? null,
    username: m.auth?.username ?? "",
    name: m.auth?.profile?.name ?? "",
    lastname: m.auth?.profile?.lastName ?? "",
    imageUrl: m.auth?.profile?.imageUrl ?? "",
  }));
}

  
  async findTeams( status: boolean){

    return await this.prisma.teams.findMany({
      where:{status : status}
    })
  }
  async search(str: string){
    const teams = await this.prisma.teams.findMany({where:{name: str}})
    if (!teams){
      throw new NotFoundException("i can find teams ");
    }
    return teams; 
  }
  async changeOwnerShipOfTheTeam(
    teamId: string,
    actorId: string,
    userId: string,
    status: Role,
  ) {
    await this.checkIsTheOwner(teamId, actorId);
    if (userId === actorId) {
      throw new BadRequestException('You cannot change your own role');
    }

    const { count } = await this.prisma.teamMember.updateMany({
      where: { team_id: teamId, User_id: userId },
      data: { role: status },
    });

    if (count === 0) {
      throw new NotFoundException('User is not part of the team');
    }

    if (status === Role.OWNER) {
      await this.prisma.teams.update({
        where: { id: teamId },
        data: { Owner_id: userId },
      });
      await this.prisma.teamMember.updateMany({
        where: { team_id: teamId, User_id: actorId },
        data: { role: Role.ADMIN },
      });
    }

    return { userId, role: status };
  }

  async removeMember(userId: string, teamId: string, actorId: string) {
    await this.checkIsTheOwner(teamId, actorId);
    if (userId === actorId) {
      throw new ForbiddenException('You cannot remove the team owner');
    }

    const member = await this.prisma.teamMember.findUnique({
      where: { User_id_team_id: { User_id: userId, team_id: teamId } },
    });
    if (!member) throw new NotFoundException('Member not found');

    try {
      await this.prisma.teamMember.delete({
        where: { User_id_team_id: { team_id: teamId, User_id: userId } },
      });
      return { message: 'Member removed' };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Member not found');
      }
      throw error;
    }
  }

  async leaveTeam(teamId: string, userId: string) {
    const user = await this.prisma.teamMember.findUnique({
      where: { User_id_team_id: { team_id: teamId, User_id: userId } },
    });
    if (!user) {
      throw new NotFoundException('Member not part of team');
    }
    if (user.role === Role.OWNER) {
      throw new ForbiddenException(
        'Team owner cannot leave the team. Transfer ownership or delete the team first.',
      );
    }

    await this.prisma.teamMember.delete({
      where: { User_id_team_id: { team_id: teamId, User_id: userId } },
    });
    return { message: 'Left team' };
  }
}