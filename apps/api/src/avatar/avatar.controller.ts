import { Controller, Get, Post, Body, Patch, Param, Delete, UploadedFile } from '@nestjs/common';
import { AvatarService } from './avatar.service';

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
  }),
)
create(@UploadedFile() file: Express.Multer.File) {
  try{
    return this.avatarService.create(file);

  }
  catch(error){
    return {error}
  }
  }

  @Get()
  findAll() {
    return this.avatarService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.avatarService.findOne(+id);
  }


  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.avatarService.remove(+id);
  }
}
