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
import { ImageUpload } from './image-upload.decorator';

@Controller('avatar')

@UseGuards(JwtAuthGuard)
export class AvatarController {
  constructor(private readonly avatarService: AvatarService) {}

 

  @Post()
  @ImageUpload("image")
  create(@UploadedFile() file: Express.Multer.File,  @Req() request:Request & { user: AccessTokenPayload }) {
    return  this.avatarService.create(file, request.user.sub );
}

  @Get()
  findAll() {
    return this.avatarService.findAll();
  }
  @Post('upload')
  @ImageUpload()
  upload(@UploadedFile() file: Express.Multer.File){
    return this.avatarService.uploadAvatar(file);
  }

  @Post(":teamId")
  @ImageUpload("image")
  uploadTeam(@UploadedFile() file: Express.Multer.File,  @Param('teamId') TeamId: string){
  return this.avatarService.timeAvatarUpload(file, TeamId);
  }
  @Get(':image')
 findOne(@Param('image') image: string, @Res() res: Response) {
    return this.avatarService.findOne(image, res);
  }


  @Delete('me')
  removeMyAvatar(@Req() request: Request & { user: AccessTokenPayload }) {
    return this.avatarService.deleteMyAvatar(request.user.sub);
  }

  @Delete('team/:teamId')
  removeTeamAvatar(
    @Param('teamId') teamId: string,
    @Req() request: Request & { user: AccessTokenPayload },
  ) {
    return this.avatarService.deleteTeamAvatar(teamId, request.user.sub);
  }

  @Delete(':image')
  remove(@Param('image') image: string) {
    return this.avatarService.remove("./upload/" + image);
  }
}
