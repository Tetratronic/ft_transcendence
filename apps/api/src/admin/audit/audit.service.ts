import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AdminActor } from '../access/actor';

export type AuditEntry = {
    actor: AdminActor;
    action: string;
    target?: { id: string; username: string };
    reason?: string;
    metadata?: Prisma.InputJsonValue;
    ipAddress?: string;
};

export type ListAuditOptions = {
    page: number;
    action?: string;
    actorId?: string;
    targetUserId?: string;
};

@Injectable()
export class AuditService {
    constructor(private readonly prisma: PrismaService) {}

    async record(entry: AuditEntry, tx?: Prisma.TransactionClient) {
        const client = tx ?? this.prisma;
        return client.adminAuditLog.create({
            data: {
                actorId: entry.actor.sub,
                actorUsername: entry.actor.username,
                actorRole: entry.actor.role,
                action: entry.action,
                targetUserId: entry.target?.id ?? null,
                targetUsername: entry.target?.username ?? null,
                reason: entry.reason?.trim() || null,
                metadata: entry.metadata,
                ipAddress: entry.ipAddress ?? null,
            },
        });
    }

    async list({ page, action, actorId, targetUserId }: ListAuditOptions) {
        const take = 20;
        const where: Prisma.AdminAuditLogWhereInput = {
            ...(action ? { action } : {}),
            ...(actorId ? { actorId } : {}),
            ...(targetUserId ? { targetUserId } : {}),
        };

        const [total, data] = await this.prisma.$transaction([
            this.prisma.adminAuditLog.count({ where }),
            this.prisma.adminAuditLog.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * take,
                take,
            }),
        ]);

        return {
            data,
            page,
            limit: take,
            total,
            totalPages: Math.max(1, Math.ceil(total / take)),
        };
    }
}
