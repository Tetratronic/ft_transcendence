import { 
  Injectable, 
  BadRequestException, 
  NotFoundException, 
  ForbiddenException, 
  ConflictException 
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';


@Injectable()
export class FriendsService {
    constructor(private readonly prisma: PrismaService) {}

    async sendFriendRequest(requesterId: string, addresseeId: string) {
        if (requesterId === addresseeId) {
            throw new BadRequestException('You cannot send a friend request to yourself');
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
            if (existing.status === FriendshipStatus.BLOCKED) {
                throw new ForbiddenException('You cannot interact with this user');
            }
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
                select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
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
                    select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
                },
            addressee: {
                select: { id: true, username: true, profile: { select: { name: true, imageUrl: true } } },
            },
            },
        });
        return friendships.map((f) => (f.requesterId === userId ? f.addressee : f.requester));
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

        const existing = await this.prisma.friendship.findFirst({
            where: {
            OR: [
                    { requesterId: userId, addresseeId: targetUserId },
                    { requesterId: targetUserId, addresseeId: userId },
                ],
            },
        });
        if (existing) {
            return this.prisma.friendship.update({
                where: { id: existing.id },
                data: {
                    requesterId: userId,
                    addresseeId: targetUserId,
                    status: FriendshipStatus.BLOCKED,
                },
            });
        }
        return this.prisma.friendship.create({
            data: {
                requesterId: userId,
                addresseeId: targetUserId,
                status: FriendshipStatus.BLOCKED,
            },
        });
    }
}
