import { Injectable } from '@nestjs/common';

import type { Response  } from 'express';
import { unlink } from 'fs';
import { fileURLToPath } from 'url';
import { PrismaService } from '../prisma/prisma.service';
// import { unlink } from 'fs/promises'
import { join, basename } from 'path'
@Injectable()
export class AvatarService {
  
  constructor(private readonly prisma: PrismaService){

  }

  
  async create(file: Express.Multer.File, userId: string) {
    console.log("image")
    if (!file){

      return {message: "no file submitted "}
    }
    console.log("user");
      const current = await this.prisma.userProfile.findUnique({
      where: { id_user: userId},
      select: { imageUrl: true },
    })

    // 2. save the new filename in the user's info
    try {
      await this.prisma.userProfile.update({
        where: {id_user: userId },
        data: { imageUrl: file.filename },
      })
    } catch (err) {
      await this.removeFile(file.filename) // DB failed, don't leave an orphan file
      throw err
    }

    // 3. only after the DB update succeeds, delete the old image
    if (current?.imageUrl && current.imageUrl !== file.filename) {
      await this.removeFile(current.imageUrl)
    }
    return {imageUrl: file.filename} ;
  }
  private  removeFile(name: string) {
    const UPLOAD_DIR = join(process.cwd(), 'upload')
    try {
      unlink(join( UPLOAD_DIR, basename(name)), (err)=>{
        // if (err) throw err;
        console.log("deleted Uploaded")
      }) // basename prevents path tricks
    } catch(err: any) {
      // file already missing: ignore
         if (err.code !== 'ENOENT') console.error('Could not delete image', err)
    }
  }
  findAll() {
    return `This action returns all avatar`;
  }

  findOne(image: string, res :Response) {
    return res.sendFile(image, { root: "./upload", })
  }
  remove(image: string) {
    try{
      unlink(image, ()=>{
        
      })
      return {message: "image deleted secessfully "}; 
    }
    catch(error){
      return {message: "Error in deleting image", error}

    }
  }
}
