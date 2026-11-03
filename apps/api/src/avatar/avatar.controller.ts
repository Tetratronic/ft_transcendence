import { Controller, Get, Post, Body, Patch, Param, Delete, UploadedFile, BadRequestException, Res, UseGuards, Req } from '@nestjs/common';
import { AvatarService } from './avatar.service';
import type {Response } from 'express'
import { FileInterceptor } from '@nestjs/platform-express';
import { UseInterceptors } from '@nestjs/common';
import { diskStorage, Multer } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';


@Controller('avatar')

@UseGuards(JwtAuthGuard)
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
create(@UploadedFile() file: Express.Multer.File,  @Req() request:Request & { user: AccessTokenPayload }) {
    return  this.avatarService.create(file, request.user.sub );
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
