import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UPLOAD_URL_PREFIX } from "./posts.constants"
import { deleteImageFile } from './image_files'
import {attachCounts} from '../feed/post.counts'
import { BadRequestException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { resolveUploadPath } from './image_files';
import { GlobalRole } from '@prisma/client';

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
        if(dto.imageUrl) {
            const filePath = resolveUploadPath(dto.imageUrl)
            if(!filePath)
                throw new NotFoundException('Invalid imageUrl')
            try {
                await fs.access(filePath)
            } catch {
                throw new BadRequestException('uploaded image not found')
            }
        }
        return this.prisma.post.create({
            data: {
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
                        profile: { select: {
                            name: true,
                            lastName: true,
                            imageUrl: true,
                        }},
                    },
                },
                category: true,
            },
        });
    }

    async findById(id: string, userId?: string) {
        const post = await this.prisma.post.findUnique({
            where: {id},
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                        profile: { select: {
                            name: true,
                            lastName: true,
                            imageUrl: true,
                        }},
                    },
                },
                category: true,
                _count: {
                    select: {likes: true, comments: true},
                },
                likes: {
                    where: {userId: {in: userId ? [userId] : []}},
                    select: {id: true},
                    take: 1,
                },
            },
        });
        if(!post) {
            throw new NotFoundException('Post not found');
        }
        return attachCounts([post])[0];
    }

    async findByAuthor(authorId: string, userId?: string) {
        const author = await this.prisma.user.findUnique({
            where: { id: authorId },
            select: { id: true },
        });
        if (!author) {
            throw new NotFoundException('Author not found');
        }
        const posts = await this.prisma.post.findMany({
            where: {authorId},
            orderBy: {createdAt: 'desc'},
            include: {
                author: 
                    {select: {
                        id: true,
                        username: true,
                        profile: { select: {
                            name: true,
                            lastName: true,
                            imageUrl: true,
                        }},
                    }},
                category: true,
                _count: {
                    select: {likes: true, comments: true},
                },
                likes: {
                    where: {userId: {in: userId ? [userId] : []}},
                    select: {id: true},
                    take: 1,
                },
            },
        });
        return attachCounts(posts)
    }

    async remove(userId: string, postId: string, role: GlobalRole = GlobalRole.USER) {
        const post = await this.prisma.post.findUnique( {
            where: { id: postId},
        });
        if (!post) {
            throw new NotFoundException('Post not found');
        }
        if (post.authorId !== userId && ![GlobalRole.MODERATOR, GlobalRole.ADMIN, GlobalRole.SUPERADMIN].some((allowed) => allowed === role)) {
            throw new ForbiddenException('You cannot delete someone else post');
        }
        
        const imageUrl = post.imageUrl
        const deleted = await this.prisma.post.delete( {where: { id: postId }})
        await deleteImageFile(imageUrl)

        return deleted
    }

    saveImageUrl(file: Express.Multer.File) {
        return { imageUrl: `${UPLOAD_URL_PREFIX}${file.filename}`, size: file.size }
    }
}
