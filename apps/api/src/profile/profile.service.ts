import { Injectable } from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

//  async create(userId:string, createProfileDto: CreateProfileDto) {

//     return await this.prisma.userProfile.create({

//       data: {
//          ...createProfileDto,
//       auth:{ 
//         connect: { 
//           id: userId 
  
//         },
//       },
//       }

//     }
//   )
      
//   }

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
  async updateUrl(Url: string, userID: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userID
      }
    });
    if( !user){
      throw new Error('User not found');
    }
    else{
      const profile = await this.prisma.userProfile.update({
        where: {id: user.id},
        data: {imageUrl: Url}
      })
      return profile;
    }
  }
  async findMyProfile(userId: string) {
   const user = await this.prisma.user.findUnique({
     where: {
       id: userId
     }
   });

   if (!user) {
     throw new Error('User not found');
   }
   else{
      const profile = await this.prisma.userProfile.findUnique({where: {id: user.id}})
     return profile;
   }
   }
   async updateMYprofile(userId: string, updateProfileDto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId
      }
    });
    if (!user) {
      throw new Error('User not found');
    }
    else {
      const profile = await this.prisma.userProfile.update({
        where: { id: user.id },
        data: updateProfileDto
      });
      return profile;
    }
  }

}