import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { attachCounts } from '../feed/post.counts';

type SearchInput = {
    q: string;
    page: number;
    limit: number;
    category?: string;
    source?: string;
    sort?: string;
    hasImage?: boolean;
    userId?: string;
};

@Injectable()
export class SearchService {
    constructor(private readonly prisma: PrismaService) {}

    async searchPosts({ q, page, limit, category, source, sort, hasImage, userId }: SearchInput) {
        const take = limit > 50 ? 50 : limit;
        const skip = (page - 1) * take;

        const where: any = {};

        if (q) {
            where.OR = [
                { content: { contains: q, mode: 'insensitive' } },
                { author: { username: { contains: q, mode: 'insensitive' } } },
                { author: { profile: { is: { name: { contains: q, mode: 'insensitive' } } } } },
                { author: { profile: { is: { lastName: { contains: q, mode: 'insensitive' } } } } },
                { team: { is: { name: { contains: q, mode: 'insensitive' } } } },
            ];
        }
        if (category)
            where.category = { slug: category };
        if (source === 'team')
            where.teamId = { not: null };
        if (source === 'user')
            where.teamId = null;
        if (hasImage)
            where.imageUrl = { not: null };

        const orderBy: any =
            sort === 'oldest'
                ? [{ createdAt: 'asc' }]
                : sort === 'liked'
                    ? [{ likes: { _count: 'desc' } }, { createdAt: 'desc' }]
                    : sort === 'commented'
                        ? [{ comments: { _count: 'desc' } }, { createdAt: 'desc' }]
                        : [{ createdAt: 'desc' }];

        const [posts, total] = await Promise.all([
            this.prisma.post.findMany({
                where,
                skip,
                take,
                orderBy,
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
                        select: { likes: true, comments: true },
                    },
                    likes: {
                        where: { userId: { in: userId ? [userId] : [] } },
                        select: { id: true },
                        take: 1,
                    },
                    team: { select: {
                        id: true,
                        name: true,
                        slug: true,
                        imageUrl: true,
                    }},
                },
            }),
            this.prisma.post.count({ where }),
        ]);

        const hasMore = skip + posts.length < total;
        return {
            data: attachCounts(posts),
            page,
            limit: take,
            total,
            totalPages: Math.ceil(total / take),
            hasMore,
            nextPage: hasMore ? page + 1 : null,
        };
    }
}
