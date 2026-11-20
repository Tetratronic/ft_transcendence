import { NotificationsService } from '../notifications/notifications.service';
import { Injectable, BadRequestException, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';


@Injectable()
export class FriendsService {
    constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationsService) {}

    async sendFriendRequest(requesterId: string, addresseeId: string) {
        if (requesterId === addresseeId) {
            throw new BadRequestException('You cannot send a friend request to yourself');
        }

        const isBlocked = await this.prisma.block.findFirst({
            where: {
                OR: [
                    { blockerId: requesterId, blockedId: addresseeId },
                    { blockerId: addresseeId, blockedId: requesterId },
                ],
            },
        });

        if (isBlocked) {
            throw new BadRequestException('Cannot send friend request due to blocking');
        }

        const existing = await this.prisma.friendship.findFirst({
            where: {
                OR: [
                    { requesterId, addresseeId },
                    { requesterId: addresseeId, addresseeId: requesterId },
                ],
            },
        });
        if (existing) {
            throw new ConflictException('A friend request or relationship already exists with this user');
        }

        return this.notifications.withNotification(async (tx) => {
            const result = await tx.friendship.create({
                data: {
                    requesterId,
                    addresseeId,
                    status: FriendshipStatus.PENDING,
                },
                include: {
                    addressee: {
                        select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                    },
                },
            });
            return {
              result,
              notice: {
                  actorId: requesterId,
                  recipientId: addresseeId,
                  text: 'sent you a friend request.',
                  href: '/friends?tab=requests',
              },
            };
        });
    }

    async acceptFriendRequest(userId: string, requestId: string) {
        const request = await this.prisma.friendship.findUnique({
            where: { id: requestId },
        });

        if (!request) {
            throw new NotFoundException('Friend request not found');
        }

        if (request.addresseeId !== userId) {
            throw new ForbiddenException('You are not authorized to accept this request');
        }

        if (request.status !== FriendshipStatus.PENDING) {
            throw new BadRequestException('Friend request is not pending');
        }

        return this.notifications.withNotification(async (tx) => {
            const [result] = await tx.friendship.updateManyAndReturn({
                where: { id: requestId, status: FriendshipStatus.PENDING },
                data: { status: FriendshipStatus.ACCEPTED },
            });
            if (!result) throw new BadRequestException('Friend request is not pending');
            return {
              result,
              notice: {
                  actorId: userId,
                  recipientId: request.requesterId,
                  text: 'accepted your friend request.',
                  href: '/friends',
              },
            };
        });
    }

    async rejectOrCancelRequest(userId: string, requestId: string) {
        const request = await this.prisma.friendship.findUnique({
            where: { id: requestId },
        });

        if (!request) {
            throw new NotFoundException('Request not found');
        }

        if (request.requesterId !== userId && request.addresseeId !== userId) {
            throw new ForbiddenException('You are not authorized to modify this request');
        }

        return this.prisma.friendship.delete({
            where: { id: requestId },
        });
    }

    async getFriendsList(userId: string) {
        const friendships = await this.prisma.friendship.findMany({
            where: {
                status: FriendshipStatus.ACCEPTED,
                OR: [{ requesterId: userId }, { addresseeId: userId }],
            },
            include: {
                requester: {
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
                addressee: {
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
            },
        });

        return friendships.map((f) => {
            const friend = f.requesterId === userId ? f.addressee : f.requester; // select the friend based of the current user
            return {
                friendshipId: f.id,
                status: f.status,
                createdAt: f.createdAt,
                friend: friend,
            };
        });
    }

    async getPendingRequests(userId: string) {
        return this.prisma.friendship.findMany({
            where: {
                addresseeId: userId,
                status: FriendshipStatus.PENDING,
            },
            include: {
                requester: {
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
            },
        });
    }

    async blockUser(userId: string, targetUserId: string) {
        if (userId === targetUserId) {
            throw new BadRequestException('You cannot block yourself');
        }

        const existingBlock = await this.prisma.block.findUnique({
            where: {
                blockerId_blockedId: {
                    blockerId: userId,
                    blockedId: targetUserId,
                },
            },
        });
        if (existingBlock) {
            throw new BadRequestException('User is already blocked');
        }

        await this.prisma.friendship.deleteMany({
            where: {
                OR: [
                        { requesterId: userId, addresseeId: targetUserId },
                        { requesterId: targetUserId, addresseeId: userId },
                ],
            },
        });

        return this.prisma.block.create({
            data: {
                blockerId: userId,
                blockedId: targetUserId,
            },
        });
    }

    async unblockUser(userId: string, targetUserId: string) {
        const block = await this.prisma.block.findUnique({
            where: {
                blockerId_blockedId: {
                    blockerId: userId,
                    blockedId: targetUserId,
                },
            },
        });

        if (!block) {
            throw new NotFoundException('Block record not found');
        }

        return this.prisma.block.delete({
            where: { id: block.id },
        });
    }

    async getOutgoingPendingRequests(userId: string) {
        return this.prisma.friendship.findMany({
            where: {
                requesterId: userId,
                status: FriendshipStatus.PENDING,
            },
            include: {
                addressee: {
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
            },
        });
    }

    async getBlockedUsers(userId: string) {
        const blocks = await this.prisma.block.findMany({
            where: {
                blockerId: userId,
            },
            include: {
                blocked: {
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
            },
        });

        return blocks.map((b) => ({
            blockId: b.id,
            createdAt: b.createdAt,
            user: b.blocked,
        }));
    }

    async searchUsers(userId: string, query: string) {
        if (!query || query.trim() === '') {
            return [];
        }

        return this.prisma.user.findMany({
            where: {
                NOT: { id: userId },
                username: {
                    contains: query,
                    mode: 'insensitive',
                },
            },
            select: {
                id: true,
                username: true,
                profile: {
                    select: {
                        name: true,
                        lastName: true,
                        imageUrl: true,
                    },
                },
            },
            take: 10,
        });
    }

    async discoverUsers(userId: string, page: number, limit: number) {
        const blocks = await this.prisma.block.findMany({
            where: {
                OR: [
                    { blockerId: userId },
                    { blockedId: userId },
                ],
            },
            select: {
                blockerId: true,
                blockedId: true,
            },
        });
        const excludedUserIds = new Set([userId]);
        for (const block of blocks) {
            excludedUserIds.add(block.blockerId);
            excludedUserIds.add(block.blockedId);
        }

        const where = { id: { notIn: [...excludedUserIds] } };
        const [total, users] = await Promise.all([
            this.prisma.user.count({ where }),
            this.prisma.user.findMany({
                where,
                orderBy: { username: 'asc' },
                skip: (page - 1) * limit,
                take: limit,
                select: {
                    id: true,
                    username: true,
                    profile: {
                        select: {
                            name: true,
                            lastName: true,
                            imageUrl: true,
                        },
                    },
                },
            }),
        ]);

        const userIds = users.map((user) => user.id);
        const friendships = userIds.length
            ? await this.prisma.friendship.findMany({
                where: {
                    OR: [
                        { requesterId: userId, addresseeId: { in: userIds } },
                        { requesterId: { in: userIds }, addresseeId: userId },
                    ],
                    status: { in: [FriendshipStatus.PENDING, FriendshipStatus.ACCEPTED] },
                },
                select: {
                    id: true,
                    requesterId: true,
                    addresseeId: true,
                    status: true,
                },
            })
            : [];
        const relationshipByUserId = new Map<string, {
            status: 'FRIENDS' | 'INCOMING_REQUEST' | 'OUTGOING_REQUEST';
            requestId?: string;
        }>();

        for (const friendship of friendships) {
            const otherUserId = friendship.requesterId === userId
                ? friendship.addresseeId
                : friendship.requesterId;
            if (friendship.status === FriendshipStatus.ACCEPTED) {
                relationshipByUserId.set(otherUserId, { status: 'FRIENDS' });
            } else if (!relationshipByUserId.has(otherUserId)) {
                relationshipByUserId.set(otherUserId, {
                    status: friendship.addresseeId === userId ? 'INCOMING_REQUEST' : 'OUTGOING_REQUEST',
                    requestId: friendship.id,
                });
            }
        }

        return {
            data: users.map((user) => ({
                ...user,
                relationship: relationshipByUserId.get(user.id) ?? { status: 'NONE' as const },
            })),
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        };
    }
}
