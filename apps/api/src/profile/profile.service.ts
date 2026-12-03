import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../prisma/prisma.service';
import { SocketGateway } from '../websocket/websocket.gateway';
import { Prisma } from '@prisma/client';

const PUBLIC_PROFILE_SELECT = {
  id: true,
  bio: true,
  imageUrl: true,
  name: true,
  lastName: true,
  headline: true,
  country: true,
  skills: true,
  interests: true,
  tools: true,
  github: true,
  twitter: true,
  linkedin: true,
  website: true,
  blog: true,
  discord: true,
  hackthebox: true,
  tryhackme: true,
  ctftime: true,
  level: true,
  created: true,
  updated: true,
  id_user: true,
  auth: {
    select: {
      username: true,
    },
  },
} satisfies Prisma.userProfileSelect;

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sockets: SocketGateway,
  ) {}

  async findOne(id: string) {
    const profile = await this.prisma.userProfile.findFirst({
      where: {
        OR: [{ id }, { id_user: id }, { auth: { username: id } }],
      },
      select: PUBLIC_PROFILE_SELECT,
    });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async search(name: string) {
  const term = name?.trim()
   
  return this.prisma.userProfile.findMany({
    where: term
      ? {
          OR: [
            { name: { startsWith: term, mode: 'insensitive' } },
            { lastName: { startsWith: term, mode: 'insensitive' } },
            { auth: { username: { startsWith: term, mode: 'insensitive' } } }
          ],
        }
      : undefined, // no search text -> return everyone
    select: {
      id: true,
      name: true,
      lastName: true,
      imageUrl: true,
      headline: true,
      country: true,
      level: true,
      id_user: true,
     auth:{select: {username: true}}
    },
    orderBy: [{ name: 'asc' }, { auth: { username: 'asc' } }],
    take: 10,
  })
  } 

  async findMyProfile(userId: string) {
 
   const user = await this.prisma.user.findUnique({
     where: {
       id: userId
      
     },
     include:{profile:{}}
   });

   if (!user) {
     throw new Error('User not found');
   }
   else{
      const profile = await this.prisma.userProfile.findUnique({where: {id: user.profile?.id}})
      
     return profile;
   }
   
   }

   async updateMYprofile(userId: string, updateProfileDto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId
      },
      include:{profile:{}}
    });
    if (!user) {
      throw new Error('User not found');
    }
    else {
      const profile = await this.prisma.userProfile.update({
        where: { id: user.profile?.id },
        data: updateProfileDto
      });
      return profile;
    }
  }
  async deleteMyProfile(user_id: string) {
    try {
      const deleted = await this.prisma.user.delete({
        where: { id: user_id },
        select: { id: true, username: true },
      });
      this.sockets.disconnectUser(user_id);
      return deleted;
    } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') throw new NotFoundException('User not found')
      if (error.code === 'P2003')
        throw new ConflictException('Transfer or delete your teams first')
    }

    throw error
  }

}
}