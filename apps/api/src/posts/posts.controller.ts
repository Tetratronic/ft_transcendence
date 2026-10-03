import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';

@Controller('posts')
export class PostsController {
    constructor(private readonly postsService: PostsService) {}

    @UseGuards(JwtAuthGuard)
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

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    remove(@Req() req: any, @Param('id') id: string) {
        return this.postsService.remove(req.user.sub, id);
    }
}
