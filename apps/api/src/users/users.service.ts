import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GlobalRole, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ListUsersQuery } from './dto/list-users.query';
import type { AuthenticatedUser } from '../auth/jwt.strategy';

const safeUserSelect = {
  id: true,
  email: true,
  username: true,
  role: true,
  bannedAt: true,
  banReason: true,
  twoFactorEnabled: true,
  createdAt: true,
  profile: { select: { id: true, name: true, lastName: true, imageUrl: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListUsersQuery) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query.role && { role: query.role }),
      ...(query.status && {
        bannedAt: query.status === 'banned' ? { not: null } : null,
      }),
      ...(search && {
        OR: [
          { username: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { profile: { name: { contains: search, mode: 'insensitive' } } },
          { profile: { lastName: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };
    const limit = 20;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: safeUserSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data,
      total,
      page: query.page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async stats() {
    const [users, banned, staff, posts] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { bannedAt: { not: null } } }),
      this.prisma.user.count({ where: { role: { not: GlobalRole.USER } } }),
      this.prisma.post.count(),
    ]);
    return { users, banned, staff, posts };
  }

  async moderationState(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        role: true,
        bannedAt: true,
        banReason: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setBan(
    id: string,
    banned: boolean,
    reason: string | undefined,
    actor: AuthenticatedUser,
  ) {
    if (id === actor.sub)
      throw new ForbiddenException('You cannot ban yourself');
    const rank: Record<GlobalRole, number> = {
      SUPERADMIN: 0,
      ADMIN: 1,
      MODERATOR: 2,
      USER: 3,
    };
    return this.prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id },
        select: { role: true },
      });
      if (!target) throw new NotFoundException('User not found');
      if (
        rank[actor.role] > rank.ADMIN ||
        rank[actor.role] >= rank[target.role]
      ) {
        throw new ForbiddenException(
          'You can only moderate users with a lower role',
        );
      }
      const user = await tx.user.update({
        where: { id },
        data: {
          bannedAt: banned ? new Date() : null,
          banReason: banned ? reason?.trim() || null : null,
        },
        select: safeUserSelect,
      });
      if (banned)
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      return user;
    });
  }

  findSafeById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    });
  }

  async updateRole(id: string, role: GlobalRole, actorId: string) {
    if (id === actorId && role !== GlobalRole.SUPERADMIN) {
      throw new ForbiddenException('You cannot demote yourself');
    }

    try {
      return await this.prisma.user.update({
        where: { id },
        data: { role },
        select: safeUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }
}
