import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GlobalRole, Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { SocketGateway } from '../../websocket/websocket.gateway';
import type { AdminActor } from '../access/actor';
import { hasPermission, Permission } from '../access/permissions';
import { assertCanAssignRole, assertCanManage, assertNotSelf } from '../access/policy';
import type {
    CreateUserDto,
    ListUsersQuery,
    UpdateBanDto,
    UpdateRoleDto,
    UpdateUserDto,
} from './admin-users.dto';

const basicUserSelect = {
    id: true,
    username: true,
    role: true,
    bannedAt: true,
    banReason: true,
    createdAt: true,
    profile: {
        select: {
            id: true,
            name: true,
            lastName: true,
            imageUrl: true,
        },
    },
} satisfies Prisma.UserSelect;

const sensitiveUserSelect = {
    ...basicUserSelect,
    email: true,
    emailVerified: true,
} satisfies Prisma.UserSelect;

const profileDetailSelect = {
    select: {
        id: true,
        name: true,
        lastName: true,
        imageUrl: true,
        headline: true,
        country: true,
        bio: true,
    },
};

const basicDetailSelect = {
    ...basicUserSelect,
    profile: profileDetailSelect,
} satisfies Prisma.UserSelect;

const sensitiveDetailSelect = {
    ...sensitiveUserSelect,
    profile: profileDetailSelect,
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminUsersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly sockets: SocketGateway,
    ) {}

    async list(actor: AdminActor, query: ListUsersQuery) {
        const canSeeSensitive = hasPermission(
            actor.role,
            Permission.UsersReadSensitive,
        );
        const search = query.search?.trim();
        const take = 20;

        const where: Prisma.UserWhereInput = {
            ...(query.role ? { role: query.role } : {}),
            ...(query.status
                ? { bannedAt: query.status === 'banned' ? { not: null } : null }
                : {}),
            ...(search
                ? {
                      OR: [
                          { username: { contains: search, mode: 'insensitive' } },
                          {
                              profile: {
                                  name: { contains: search, mode: 'insensitive' },
                              },
                          },
                          {
                              profile: {
                                  lastName: {
                                      contains: search,
                                      mode: 'insensitive',
                                  },
                              },
                          },
                          ...(canSeeSensitive
                              ? [
                                    {
                                        email: {
                                            contains: search,
                                            mode: 'insensitive' as const,
                                        },
                                    },
                                ]
                              : []),
                      ],
                  }
                : {}),
        };

        const skip = (query.page - 1) * take;

        if (canSeeSensitive) {
            const [total, data] = await Promise.all([
                this.prisma.user.count({ where }),
                this.prisma.user.findMany({
                    where,
                    select: sensitiveUserSelect,
                    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                    skip,
                    take,
                }),
            ]);
            return this.pageResult(data, total, query.page, take);
        }

        const [total, data] = await Promise.all([
            this.prisma.user.count({ where }),
            this.prisma.user.findMany({
                where,
                select: basicUserSelect,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                skip,
                take,
            }),
        ]);
        return this.pageResult(data, total, query.page, take);
    }

    async stats() {
        const [users, banned, verified, posts, byRole] = await Promise.all([
            this.prisma.user.count(),
            this.prisma.user.count({ where: { bannedAt: { not: null } } }),
            this.prisma.user.count({ where: { emailVerified: true } }),
            this.prisma.post.count(),
            this.prisma.user.groupBy({
                by: ['role'],
                _count: { _all: true },
            }),
        ]);

        const roles: Record<GlobalRole, number> = {
            USER: 0,
            MODERATOR: 0,
            ADMIN: 0,
        };
        for (const row of byRole) roles[row.role] = row._count._all;

        return {
            users,
            banned,
            verified,
            staff: roles.MODERATOR + roles.ADMIN,
            posts,
            roles,
        };
    }

    async findOne(actor: AdminActor, id: string) {
        const canSeeSensitive = hasPermission(
            actor.role,
            Permission.UsersReadSensitive,
        );

        const user = await this.prisma.user.findUnique({
            where: { id },
            select: canSeeSensitive ? sensitiveDetailSelect : basicDetailSelect,
        });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    async create(actor: AdminActor, dto: CreateUserDto) {
        const role = dto.role ?? GlobalRole.USER;
        assertCanAssignRole(actor, role);

        const email = dto.email.trim().toLowerCase();
        const username = dto.username.trim();
        const passwordHash = await bcrypt.hash(dto.password, 12);

        try {
            return await this.prisma.$transaction(async (tx) => {
                const user = await tx.user.create({
                    data: {
                        email,
                        username,
                        passwordHash,
                        role,
                        emailVerified: dto.emailVerified ?? true,
                        profile: {
                            create: {
                                name: username,
                                email,
                                skills: [],
                                interests: [],
                                tools: [],
                            },
                        },
                    },
                    select: sensitiveUserSelect,
                });

                return user;
            });
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    async update(
        actor: AdminActor,
        id: string,
        dto: UpdateUserDto,
    ) {
        const target = await this.getTarget(id);
        assertCanManage(actor, target);

        const data: Prisma.UserUpdateInput = {};
        if (dto.username !== undefined) data.username = dto.username.trim();
        if (dto.email !== undefined) data.email = dto.email.trim().toLowerCase();
        if (dto.emailVerified !== undefined)
            data.emailVerified = dto.emailVerified;
        if (dto.password !== undefined)
            data.passwordHash = await bcrypt.hash(dto.password, 12);

        const profile: {
            name?: string | null;
            lastName?: string | null;
            headline?: string | null;
            country?: string | null;
            bio?: string | null;
            email?: string;
        } = {};
        if (dto.name !== undefined) profile.name = dto.name.trim() || null;
        if (dto.lastName !== undefined)
            profile.lastName = dto.lastName.trim() || null;
        if (dto.headline !== undefined)
            profile.headline = dto.headline.trim() || null;
        if (dto.country !== undefined)
            profile.country = dto.country.trim() || null;
        if (dto.bio !== undefined) profile.bio = dto.bio.trim() || null;
        if (dto.email !== undefined)
            profile.email = dto.email.trim().toLowerCase();

        const hasProfileChanges = Object.keys(profile).length > 0;

        if (Object.keys(data).length === 0 && !hasProfileChanges)
            return this.findOne(actor, id);

        try {
            return await this.prisma.$transaction(async (tx) => {
                if (Object.keys(data).length > 0) {
                    await tx.user.update({ where: { id }, data });
                }

                if (hasProfileChanges) {
                    await tx.userProfile.upsert({
                        where: { id_user: id },
                        create: {
                            id_user: id,
                            name: dto.username?.trim() ?? target.username,
                            skills: [],
                            interests: [],
                            tools: [],
                            ...profile,
                        },
                        update: profile,
                    });
                }

                if (dto.password !== undefined) {
                    await tx.refreshToken.updateMany({
                        where: { userId: id, revokedAt: null },
                        data: { revokedAt: new Date() },
                    });
                }

                return tx.user.findUniqueOrThrow({
                    where: { id },
                    select: sensitiveUserSelect,
                });
            });
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    async remove(
        actor: AdminActor,
        id: string,
    ) {
        const target = await this.getTarget(id);
        assertCanManage(actor, target);

        try {
            await this.prisma.user.delete({ where: { id } });
            return { id, username: target.username };
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    async updateRole(
        actor: AdminActor,
        id: string,
        dto: UpdateRoleDto,
    ) {
        assertNotSelf(actor, id);
        const target = await this.getTarget(id);
        if (target.role === dto.role) return this.findOne(actor, id);

        assertCanAssignRole(actor, dto.role);
        assertCanManage(actor, target);

        try {
            return await this.prisma.user.update({
                where: { id },
                data: { role: dto.role },
                select: sensitiveUserSelect,
            });
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    async setBan(
        actor: AdminActor,
        id: string,
        dto: UpdateBanDto,
    ) {
        const target = await this.getTarget(id);
        assertCanManage(actor, target);

        const user = await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.update({
                where: { id },
                data: {
                    bannedAt: dto.banned ? new Date() : null,
                    banReason: dto.banned ? dto.reason?.trim() || null : null,
                },
                select: sensitiveUserSelect,
            });

            if (dto.banned) {
                await tx.refreshToken.updateMany({
                    where: { userId: id, revokedAt: null },
                    data: { revokedAt: new Date() },
                });
            }

            return user;
        });

        if (dto.banned) {
            this.sockets.disconnectUser(id);
        }

        return user;
    }

    async revokeSessions(actor: AdminActor, id: string) {
        const target = await this.getTarget(id);
        assertCanManage(actor, target);

        return this.prisma.$transaction(async (tx) => {
            const result = await tx.refreshToken.updateMany({
                where: { userId: id, revokedAt: null },
                data: { revokedAt: new Date() },
            });

            return { revoked: result.count };
        });
    }

    private async getTarget(id: string) {
        const target = await this.prisma.user.findUnique({
            where: { id },
            select: { id: true, username: true, role: true },
        });
        if (!target) throw new NotFoundException('User not found');
        return target;
    }

    private pageResult<T>(data: T[], total: number, page: number, take: number) {
        return {
            data,
            page,
            limit: take,
            total,
            totalPages: Math.max(1, Math.ceil(total / take)),
        };
    }

    private handleWriteError(error: unknown): never {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2002')
                throw new ConflictException('Username or email is already in use');
            if (error.code === 'P2025')
                throw new NotFoundException('User not found');
            if (error.code === 'P2003')
                throw new ConflictException(
                    'Transfer or delete owned teams first',
                );
        }
        throw error;
    }
}
