import { Controller, Get, Post, Body, Patch, Param, Delete, UploadedFile, BadRequestException, Res } from '@nestjs/common';
import { AvatarService } from './avatar.service';
import type {Response } from 'express'
import { FileInterceptor } from '@nestjs/platform-express';
import { UseInterceptors } from '@nestjs/common';
import { diskStorage, Multer } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';


@Controller('avatar')

export class AvatarController {
  constructor(private readonly avatarService: AvatarService) {}

  @Post()
  @UseInterceptors(
  FileInterceptor("image", {
    storage: diskStorage({
      destination: "./upload",
      filename: (req, file, callback) => {
        const uniqueSuffix = randomUUID().toString()
        callback(null, uniqueSuffix + extname(file.originalname));
      
      },
    
  
    }),
      fileFilter: (req, file, callback)=>{
      
            if (file.mimetype.startsWith("image")){
                  callback(null, true);
            }
            else{
             callback(new BadRequestException("not supported type"), false)
            }
        },
        limits: { fileSize: 1024 *1024 * 4}
  }),
)
create(@UploadedFile() file: Express.Multer.File) {
  try{
    return  this.avatarService.create(file);

  }
  catch(error){
    return {error}
  }
  }

  @Get()
  findAll() {
    return this.avatarService.findAll();
  }

  @Get(':image')
 findOne(@Param('image') image: string, @Res() res: Response) {
    return this.avatarService.findOne(image, res);
  }


  @Delete(':image')
  remove(@Param('image') image: string) {
    return this.avatarService.remove("./upload/" + image);
  }
}
