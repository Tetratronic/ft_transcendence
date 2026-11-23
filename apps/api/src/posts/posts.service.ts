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
import { UpdatePostDto } from "./dto/update-post.dto";

@Injectable()
export class PostsService{
    constructor(private readonly prisma: PrismaService) {}

    async create(userId: string, dto: CreatePostDto) {
        const category = await this.prisma.category.findUnique({
            where: { id: dto.categoryId },
        });
        if(dto.teamId) {
            const membership = await this.prisma.teamMember.findUnique({
                where: {User_id_team_id: {User_id: userId, team_id: dto.teamId}}
            })
            if (!membership)
                throw new ForbiddenException('You are not a member of this team')
        }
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
                teamId: dto.teamId ?? null,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                        profile: { select: {
                            id: true,
                            name: true,
                            lastName: true,
                            imageUrl: true,
                        }},
                    },
                },
                category: true,
                team: {select: {
                    id: true,
                    name: true,
                    slug: true,
                    imageUrl: true,
                }}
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
                            id: true,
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
                team: {select: {
                    id: true,
                    name: true,
                    slug: true,
                    imageUrl: true,
                }}
            },
        });
        if(!post) {
            throw new NotFoundException('Post not found');
        }
        return attachCounts([post])[0];
    }

    async findByAuthor(authorId: string, userId?: string, page = 1, limit = 10) {
        const author = await this.prisma.user.findUnique({
            where: { id: authorId },
            select: { id: true },
        });
        if (!author) {
            throw new NotFoundException('Author not found');
        }

        const safePage = Math.max(1, Math.floor(page) || 1);
        const take = Math.min(Math.max(1, Math.floor(limit) || 10), 50);
        const skip = (safePage - 1) * take;
        const where = { authorId, teamId: null };

        const [total, posts] = await Promise.all([
            this.prisma.post.count({ where }),
            this.prisma.post.findMany({
                where,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                skip,
                take,
                include: {
                    author: {
                        select: {
                            id: true,
                            username: true,
                            profile: {
                                select: {
                                    id: true,
                                    name: true,
                                    lastName: true,
                                    imageUrl: true,
                                },
                            },
                        },
                    },
                    category: true,
                    _count: {
                        select: { likes: true, comments: true },
                    },
                    likes: {
                        where: { userId: { in: userId ? [userId] : [] } },
                        select: { id: true },
                        take: 1,
                    },
                    team: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            imageUrl: true,
                        },
                    },
                },
            }),
        ]);

        const hasMore = skip + posts.length < total;
        return {
            data: attachCounts(posts),
            page: safePage,
            limit: take,
            total,
            totalPages: Math.ceil(total / take),
            hasMore,
            nextPage: hasMore ? safePage + 1 : null,
        };
    }

    async teamPosts(teamId: string, userId?: string, page = 1, pageSize = 10) {
        const team = await this.prisma.teams.findUnique({ where: { id: teamId }, select: { id: true } });
        if (!team) throw new NotFoundException('Team not found');

        const safePage = Math.max(1, Math.floor(page) || 1);
        const take = Math.min(Math.max(1, Math.floor(pageSize) || 10), 50);
        const skip = (safePage - 1) * take;

        const where = { teamId };
        const [total, posts] = await Promise.all([
            this.prisma.post.count({ where }),
            this.prisma.post.findMany({
                where,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], // stable order across pages
                skip,
                take,
                include: {
                    author: {
                        select: {
                            id: true,
                            username: true,
                            profile: { select: { id: true, name: true, lastName: true, imageUrl: true } },
                        },
                    },
                    category: true,
                    _count: { select: { likes: true, comments: true } },
                    likes: {
                        where: { userId: { in: userId ? [userId] : [] } },
                        select: { id: true },
                        take: 1,
                    },
                    team: { select: { id: true, name: true, slug: true, imageUrl: true } },
                },
            }),
        ]);

        const hasMore = skip + posts.length < total;
        return {
            items: attachCounts(posts),
            page: safePage,
            pageSize: take,
            total,
            totalPages: Math.max(1, Math.ceil(total / take)),
            hasMore,
            nextPage: hasMore ? safePage + 1 : null,
        };
    }
    async remove(userId: string, postId: string, role: GlobalRole = GlobalRole.USER) {
        const post = await this.prisma.post.findUnique( {
            where: { id: postId},
        });
        if (!post) {
            throw new NotFoundException('Post not found');
        }
        if (
            post.authorId !== userId &&
            !this.canModerate(role) &&
            !(await this.canManageTeamPost(userId, post.teamId))
        ) {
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

    async update(userId: string, postId: string, dto: UpdatePostDto, role: GlobalRole = GlobalRole.USER) {
        const post = await this.prisma.post.findUnique({
            where: {id: postId},
            select: {id: true, authorId: true, imageUrl: true, teamId: true},
        });
        if (!post)
            throw new NotFoundException('post not found');
        if (
            post.authorId !== userId &&
            !this.canModerate(role) &&
            !(await this.canManageTeamPost(userId, post.teamId))
        ) {
            throw new ForbiddenException('You cannot edit someone else post');
        }

        const data: {
            content?: string;
            categoryId?: string;
            imageUrl?: string | null;
        } = {};

        if (dto.content !== undefined)
            data.content = dto.content;
        if (dto.categoryId !== undefined) {
            const category = await this.prisma.category.findUnique({
                where: {id: dto.categoryId},
                select: {id: true},
            });
            if (!category)
                throw new NotFoundException('category not found');
            data.categoryId = dto.categoryId;
        }
        if (dto.imageUrl !== undefined) {
            if (dto.imageUrl !== null) {
                const filePath = resolveUploadPath(dto.imageUrl);
                if (!filePath)
                    throw new NotFoundException('Invalid imageUrl');
                try {
                    await fs.access(filePath);
                } catch {
                    throw new BadRequestException('uploaded image not found');
                }
            }
            data.imageUrl = dto.imageUrl;
        }

        if (Object.keys(data).length === 0)
            throw new BadRequestException('No fields to update');

        await this.prisma.post.update({
            where: {id: postId},
            data,
        });

        if (dto.imageUrl !== undefined && post.imageUrl && post.imageUrl !== dto.imageUrl)
            await deleteImageFile(post.imageUrl);

        return this.findById(postId, userId);
    }

    private canModerate(role: GlobalRole) {
        return role === GlobalRole.MODERATOR ||
            role === GlobalRole.ADMIN ||
            role === GlobalRole.SUPERADMIN;
    }

    private async canManageTeamPost(userId: string, teamId: string | null) {
        if (!teamId) return false;
        const member = await this.prisma.teamMember.findUnique({
            where: { User_id_team_id: { User_id: userId, team_id: teamId } },
            select: { role: true },
        });
        return member?.role === 'OWNER' || member?.role === 'ADMIN';
    }
}
