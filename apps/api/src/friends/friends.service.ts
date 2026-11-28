import { Injectable, BadRequestException, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';


@Injectable()
export class FriendsService {
    constructor(private readonly prisma: PrismaService) {}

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

        return this.prisma.friendship.create({
            data: {
                requesterId,
                addresseeId,
                status: FriendshipStatus.PENDING,
            },
            include: {
                addressee: {
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
                },
            },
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

        return this.prisma.friendship.update({
            where: { id: requestId },
            data: { status: FriendshipStatus.ACCEPTED },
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
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
                },
                addressee: {
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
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
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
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
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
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
                    select: { id: true, username: true, profile: { select: { id: true, name: true, lastName: true, imageUrl: true } } },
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
                        id: true,
                        name: true,
                        lastName: true,
                        imageUrl: true,
                    },
                },
            },
            take: 10,
        });
    }
}
