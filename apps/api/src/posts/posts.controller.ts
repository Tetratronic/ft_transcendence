import { Body, Controller, Delete, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors, Query, BadRequestException, Patch } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomBytes } from 'crypto';
import multer from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UPLOAD_DIR, ALLOWED_IMAGE_TYPES } from './posts.constants';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { Dot } from 'lucide-react';
import { UpdatePostDto } from './dto/update-post.dto';

@Controller('posts')
export class PostsController {
    constructor(private readonly postsService: PostsService) {}

    @UseGuards(JwtAuthGuard)
    @Post()
    create(@Req() req: any, @Body() dto: CreatePostDto) {
        return this.postsService.create(req.user.sub, dto);
    }

    @UseGuards(OptionalJwtAuthGuard)
    @Get(':id')
    findById(@Req() req: any, @Param('id') id: string) {
        return this.postsService.findById(id, req.user?.sub);
    }

    @UseGuards(OptionalJwtAuthGuard)
    @Get('author/:authorId')
    findByAuthor(
        @Req() req: any,
        @Param('authorId') authorId: string,
        @Query('page') page = '1',
        @Query('limit') limit = '10',
    ) {
        return this.postsService.findByAuthor(authorId, req.user?.sub, Number(page), Number(limit));
    }

    @UseGuards(OptionalJwtAuthGuard)
    @Get('team/:teamId')
    teamPosts(
        @Param('teamId') teamId: string,
        @Query('page') page = '1',
        @Query('limit') limit?: string,
        @Query('pageSize') pageSize?: string,
        @Req() req?: any,
    ) {
        return this.postsService.teamPosts(
            teamId,
            req?.user?.sub,
            Number(page),
            Number(limit ?? pageSize ?? 10),
        );
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    remove(@Req() req: any, @Param('id') id: string) {
        return this.postsService.remove(req.user.sub, id, req.user.role);
    }

    @UseGuards(JwtAuthGuard)
    @Post('image')
    @UseInterceptors(FileInterceptor('file', {
        storage: multer.diskStorage({
            destination: UPLOAD_DIR,
            filename: (_req, file, cb) => {
                const ext = ALLOWED_IMAGE_TYPES[file.mimetype]
                cb(null, `${Date.now()}-${randomBytes(8).toString('hex')}${ext}`);
            },
        }),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
                cb(new BadRequestException('Only png, jpg, gif or webp images are allowed'), false);
                return;
            }
            cb(null, true);
        },
    }))
    uploadImage(@UploadedFile() file?: Express.Multer.File) {
        if (!file)
            throw new BadRequestException('No file was uploaded (field name must be "file")');
        return this.postsService.saveImageUrl(file);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id')
    update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdatePostDto ) {
        return this.postsService.update(req.user.sub, id, dto, req.user.role);
    }
}
