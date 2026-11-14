import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateCommentDto } from './dto/create-comment.dto'
import { GlobalRole } from '@prisma/client';

type CommentWithAuthor = {
    id: string;
    postId: string;
    content: string;
    createdAt: Date;
    updatedAt: Date;
    author: {
        id: string;
        username: string;
        profile: { imageUrl: string | null} | null;
    };
};

@Injectable()
export class CommentsService {
    constructor(private readonly prisma: PrismaService) {}

    private async ensurePost(postId: string) {
        const post = await this.prisma.post.findUnique({
            where: {id: postId},
            select: {id: true},
        });
        if(!post)
            throw new NotFoundException('Post not found');
    }

    private formatComment(comment: CommentWithAuthor) {
        const { profile, ...author} = comment.author

        return {
            id: comment.id,
            postId: comment.postId,
            content: comment.content,
            createdAt: comment.createdAt,
            updatedAt: comment.updatedAt,
            author: {
                ...author,
                avatar: profile?.imageUrl ?? null,
            },
        };
    }

    async create(userId: string, postId: string, dto: CreateCommentDto) {
        await this.ensurePost(postId);

        const comment = await this.prisma.comment.create({
            data: {
                content: dto.content,
                authorId: userId,
                postId,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {imageUrl: true},
                        },
                    },
                },
            },
        });
        const commentCount = await this.prisma.comment.count({
            where: {postId}
        });
        return {
            ...this.formatComment(comment),
            commentCount,
        };
    }

    async findByPost(postId: string, page: number, limit: number) {
        await this.ensurePost(postId)

        const take = Math.min(limit, 50)
        const skip = (page - 1) * take

        const [comments, total] = await Promise.all([
            this.prisma.comment.findMany({
                where: { postId },
                skip,
                take,
                orderBy: [
                    { createdAt: 'desc'},
                    {id: 'desc'},
                ],
                include: {
                    author: {
                        select: {
                            id: true,
                            username: true,
                            profile: { select: {imageUrl: true }, },
                        },
                    },
                },
            }),
            this.prisma.comment.count( { where: {postId }, }, ),
        ]);
        const hasMore = skip + comments.length < total

        return {
            data: comments.map((comment) => this.formatComment(comment)),
            page,
            limit: take,
            total,
            totalPages: Math.ceil(total / take),
            hasMore,
            nextPage: hasMore ? page + 1 : null,
        };
    }

    async remove (userId: string, postId: string, commentId: string, role: GlobalRole = GlobalRole.USER) {
        const comment = await this.prisma.comment.findFirst({
            where: {
                id: commentId,
                postId,
            },
            select: {
                id: true,
                authorId: true,
            },
        });
        if (!comment)
            throw new NotFoundException('Comment not found');
        if (comment.authorId !== userId && ![GlobalRole.MODERATOR, GlobalRole.ADMIN, GlobalRole.SUPERADMIN].some((allowed) => allowed === role))
            throw new ForbiddenException('You can only delete your own comments');
        
        await this.prisma.comment.delete({
            where: {id: commentId},
        });

        const commentCount = await this.prisma.comment.count({
            where: {postId},
        });
        return {
            deleted: true,
            commentCount,
        };
    }
}
