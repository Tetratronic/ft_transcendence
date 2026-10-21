import { Injectable } from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../prisma/prisma.service';

import { updateAvatar } from './dto/update-avatar.dto';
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
    
    const user = await this.prisma.user.findUnique({where:{id: id}})
    
      return await this.prisma.userProfile.delete({
        where: { id: id },
      });}


  async search(name: string) {
    return await this.prisma.userProfile.findMany({
      where:{
        name:name
      }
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
  async getUser(username: string){
      
    const user = await this.prisma.userProfile.findUnique({where:{
      name:username
    },

  })
 
    console.log(user);
    return user;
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

    return await this.prisma.user.delete({where:{id: user_id},
    include:{profile:{}}})
  }
}