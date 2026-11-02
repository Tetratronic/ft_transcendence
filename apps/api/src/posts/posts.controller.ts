import { Body, Controller, Delete, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomBytes } from 'crypto';
import multer from 'multer';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UPLOAD_DIR, ALLOWED_IMAGE_TYPES } from './posts.constants';

@Controller('posts')
export class PostsController {
    constructor(private readonly postsService: PostsService) {}

    @UseGuards(SessionAuthGuard)
    @Post()
    create(@Req() req: any, @Body() dto: CreatePostDto) {
        return this.postsService.create(req.user.sub, dto);
    }

    @Get(':id')
    findById(@Param('id') id: string) {
        return this.postsService.findById(id);
    }

    @Get('author/:authorId')
    findByAuthor(@Param('authorId') authorId: string) {
        return this.postsService.findByAuthor(authorId);
    }

    @UseGuards(SessionAuthGuard)
    @Delete(':id')
    remove(@Req() req: any, @Param('id') id: string) {
        return this.postsService.remove(req.user.sub, id);
    }

    @UseGuards(SessionAuthGuard)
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
}
