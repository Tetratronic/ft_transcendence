import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UPLOAD_URL_PREFIX } from "./posts.constants"

@Injectable()
export class PostsService{
    constructor(private readonly prisma: PrismaService) {}

    async create(userId: string, dto: CreatePostDto) {
        const category = await this.prisma.category.findUnique({
            where: { id: dto.categoryId },
        });
        if (!category){
            throw new NotFoundException('Category not found');
        }
        return this.prisma.post.create({
            data: {
                title: dto.title,
                content: dto.content,
                imageUrl: dto.imageUrl ?? null,
                authorId: userId,
                categoryId: dto.categoryId,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    },
                },
                category: true,
            },
        });
    }

    async findById(id: string) {
        const post = await this.prisma.post.findUnique({
            where: {id},
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    },
                },
                category: true,
            },
        });
        if(!post) {
            throw new NotFoundException('Post not found');
        }
        return post;
    }

    async findByAuthor(authorId: string) {
        return this.prisma.post.findMany( {
            where: { authorId },
            orderBy: { createdAt: 'desc' },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    },
                },
                category: true,
            },
        });
    }

    async remove(userId: string, postId: string) {
        const post = await this.prisma.post.findUnique( {
            where: { id: postId},
        });
        if (!post) {
            throw new NotFoundException('Post not found');
        }
        if (post.authorId !== userId) {
            throw new ForbiddenException('You cannot delete someone else post');
        }
        return this.prisma.post.delete({
            where: { id: postId },
        });
    }

    saveImageUrl(file: Express.Multer.File) {
        return { imageUrl: `${UPLOAD_URL_PREFIX}${file.filename}`, size: file.size }
    }
}
