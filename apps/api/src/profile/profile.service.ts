import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../prisma/prisma.service';

import { updateAvatar } from './dto/update-avatar.dto';
import { Prisma } from '@prisma/client';

const PUBLIC_PROFILE_SELECT = {
  id: true,
  bio: true,
  imageUrl: true,
  name: true,
  lastName: true,
  headline: true,
  country: true,
  timezone: true,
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
  constructor(private readonly prisma: PrismaService) {}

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

  async update(id: string, updateProfileDto: UpdateProfileDto, actorId: string) {
    const existing = await this.prisma.userProfile.findUnique({
      where: { id },
      select: { id_user: true },
    });
    if (!existing) throw new NotFoundException('Profile not found');
    if (existing.id_user !== actorId) {
      throw new ForbiddenException('You can only update your own profile');
    }

    try{
      return await this.prisma.userProfile.update({
        where: { id },
        data: updateProfileDto,
      });

    }
    catch(error){
      throw new ConflictException("conflict in updating  profile")
    }
  }

  async remove(id: string, actorId: string) {
    if (id !== actorId) {
      throw new ForbiddenException('You can only delete your own account');
    }

    try {
      return await this.prisma.user.delete({
        where: { id },
        select: { id: true, username: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') throw new NotFoundException('User not found');
        if (error.code === 'P2003') {
          throw new ConflictException('Transfer or delete your teams first');
        }
      }

      throw error;
    }
  }


  async search(name: string) {
  const term = name?.trim()
   
  return this.prisma.userProfile.findMany({
    where: term
      ? {
          OR: [
            { name: { startsWith: term, mode: 'insensitive' } },
            { lastName: { startsWith: term, mode: 'insensitive' } },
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
      // do not select email here, this list is public
    },
    orderBy: { name: 'asc' },
    take: 10,
  })
  } 
  async updateUrl(Url: updateAvatar, userID: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userID
      },
      include:{profile:{}}
    });
    if( !user){
      throw new Error('User not found');
    }
    else{
      const profile = await this.prisma.userProfile.update({
        where: {id: user.profile?.id},
        data: {imageUrl: Url.imageUrl}
      })
      return profile;
    }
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
      return await this.prisma.user.delete({
        where: { id: user_id },
        select: { id: true, username: true },
      });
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