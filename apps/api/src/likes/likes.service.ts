import { Injectable, NotFoundException } from "@nestjs/common"
import { PrismaService } from "../prisma/prisma.service"

@Injectable()
export class LikesService {
    constructor(private readonly prisma: PrismaService) {}

    async ensurePost(postId: string): Promise<void> {
        const post = await this.prisma.post.findUnique({
            where: { id: postId },
            select: { id: true },
        });
        if(!post)
            throw new NotFoundException('Post not found')
    }

    async like(userId: string, postId: string) {
        await this.ensurePost(postId)

        await this.prisma.like.upsert({
            where: { userId_postId: {userId, postId}},
            update: {},
            create: { userId, postId},
        });
        return {
            liked: true,
            likeCount: await this.prisma.like.count({ where: { postId }}),
        }
    }

    async unlike(userId: string, postId: string) {
        await this.ensurePost(postId)

        await this.prisma.like.deleteMany({
            where: {userId, postId},
        });

        return {
            liked: false,
            likeCount: await this.prisma.like.count({ where: {postId} }),
        }
    }
}
