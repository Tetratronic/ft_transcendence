import { ForbiddenException } from '@nestjs/common';
import { GlobalRole, Prisma } from '@prisma/client';
import type { AdminActor } from './actor';
import { assignableRoles, canManage } from './permissions';

export type PolicyTarget = {
    id: string;
    username: string;
    role: GlobalRole;
};

export function assertNotSelf(actor: AdminActor, targetId: string) {
    if (actor.sub === targetId)
        throw new ForbiddenException('You cannot perform this action on yourself');
}

export function assertCanManage(actor: AdminActor, target: PolicyTarget) {
    assertNotSelf(actor, target.id);
    if (!canManage(actor.role, target.role))
        throw new ForbiddenException('You can only manage users with a lower role');
}

export function assertCanAssignRole(actor: AdminActor, role: GlobalRole) {
    if (!assignableRoles(actor.role).includes(role))
        throw new ForbiddenException('You cannot grant this role');
}

export function isPeerSuperadmin(actor: AdminActor, target: PolicyTarget) {
    return actor.role === GlobalRole.SUPERADMIN && target.role === GlobalRole.SUPERADMIN;
}

export async function assertNotLastSuperadmin(
    tx: Prisma.TransactionClient,
    target: PolicyTarget,
    nextRole?: GlobalRole | null,
) {
    if (target.role !== GlobalRole.SUPERADMIN) return;
    if (nextRole === GlobalRole.SUPERADMIN) return;

    const superadmins = await tx.user.count({
        where: { role: GlobalRole.SUPERADMIN },
    });
    if (superadmins <= 1)
        throw new ForbiddenException('At least one superadmin is required');
}
