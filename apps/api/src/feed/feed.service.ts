import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FeedService {
    constructor(private readonly prisma: PrismaService) {}

    async getFeed({ page, limit, category }: {page:number, limit: number, category?: string}) {
        const take = limit > 50 ? 50 : limit;
        const skip = (page - 1) * take;

        const where = category ? {
            category: {
                slug: category,
            },
        } : {}

        const [posts, total] = await Promise.all([
            this.prisma.post.findMany({
                where,
                skip,
                take,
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
            }),
            this.prisma.post.count({ where }),
        ]);

        return {
            data: posts,
            page,
            limit: take,
            total,
            totalpages: Math.ceil(total / take),
        };
    }
}
