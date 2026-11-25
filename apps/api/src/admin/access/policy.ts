import { ForbiddenException } from '@nestjs/common';
import { GlobalRole } from '@prisma/client';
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
