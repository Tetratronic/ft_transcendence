import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../prisma/prisma.service';

import { updateAvatar } from './dto/update-avatar.dto';
import { Prisma } from '@prisma/client';
@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}



 async findAll() {
  
    return await this.prisma.userProfile.findMany();
  }

 async findOne(id: string) {
    return await this.prisma.userProfile.findUnique({
      where: { id},
    });
  }

 async update(id: string, updateProfileDto: UpdateProfileDto) {

    return await this.prisma.userProfile.update({
      where: { id },
      data: updateProfileDto,
    });
  }

  async remove(id: string) {
    
   try {
    return await this.prisma.user.delete({ where: { id: id } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') throw new NotFoundException('User not found')
      if (error.code === 'P2003')
        throw new ConflictException('Transfer or delete your teams first')
    }
    console.log(error);
    throw error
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
  async deleteMyProfile(user_id:string){

  try {
    return await this.prisma.user.delete({ where: { id: user_id } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') throw new NotFoundException('User not found')
      if (error.code === 'P2003')
        throw new ConflictException('Transfer or delete your teams first')
    }
    console.log(error);
    throw error
  }

}
}