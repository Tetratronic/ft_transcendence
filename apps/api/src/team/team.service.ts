import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { PrismaService } from '../prisma/prisma.service'
import { NotFoundError } from 'rxjs';

@Injectable()
export class TeamService {
  constructor( private readonly prisma: PrismaService){}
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

      throw new BadRequestException(error)
  }
  
  }

  async  findAll() {
    return await this.prisma.teams.findMany();
  }

 async  findOne(id: string) {
    const team = await this.prisma.teams.findUnique({where: {id: id}});
    if (!team){
   
      return new NotFoundException("team not found")

    }
    return team; 
  }

 async update(id: string, updateTeamDto: UpdateTeamDto, user_id : string) {
    // id is of the user just the
    const member = await this.prisma.teams.findUnique({where:{id: id},
      include:{
        member:{where:{User_id: user_id}}
      }
    })
    if (!member?.member)
        throw new Error("member is not part of this team");
    return await  this.prisma.teams.update({
      where:{id: id},
      data:{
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
      }
    });
  }
// should be check if is admin 
  async remove(id: string) {
    return  await this.prisma.teams.delete({where:{id: id}});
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
          profile: {
            select: {
              name: true,
              lastName: true,
              imageUrl: true,
            },
          },
        },
      },
    },
  });

  console.log(members, 'members ')
  // flatten to match the frontend TeamMember type
  return members.map((m) => ({
    id: m.id,
    role: m.role,
    User_id: m.User_id,
    name: m.auth?.profile?.name ?? "",
    lastname: m.auth?.profile?.lastName ?? "",
    imageUrl: m.auth?.profile?.imageUrl ?? "",
  }));
}

async joinTeam(user_id: string, id: string){

   
   return await this.prisma.teams.update(
      {where:{id: id},
    data:{
      member:{
        // User_id: user_id,
        connect:{id: user_id}
      }      
    }})
  }

  async LeaveTeam(user_id: string, id: string){

    
   
    return await this.prisma.teams.update(
    { where:{id: id},
      data:{
        member:{
          disconnect:{id: user_id}
      }      
    }
  })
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


}
