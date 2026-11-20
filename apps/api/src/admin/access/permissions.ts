import { GlobalRole } from '@prisma/client';

export enum Permission {
  AdminAccess = 'admin.access',
  StatsRead = 'stats.read',
  UsersRead = 'users.read',
  UsersReadSensitive = 'users.read.sensitive',
  UsersCreate = 'users.create',
  UsersUpdate = 'users.update',
  UsersDelete = 'users.delete',
  UsersBan = 'users.ban',
  UsersRoleAssign = 'users.role.assign',
  UsersSessionsRevoke = 'users.sessions.revoke',
  AuditRead = 'audit.read',
  ContentModerate = 'content.moderate',
  TeamsManage = 'teams.manage',
  TeamsDelete = 'teams.delete',
}

export const ROLE_RANK: Record<GlobalRole, number> = {
  USER: 0,
  MODERATOR: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
};

const MODERATOR_PERMISSIONS: readonly Permission[] = [
  Permission.AdminAccess,
  Permission.StatsRead,
  Permission.UsersRead,
  Permission.UsersBan,
  Permission.ContentModerate,
  Permission.TeamsManage,
];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  ...MODERATOR_PERMISSIONS,
  Permission.UsersReadSensitive,
  Permission.UsersCreate,
  Permission.UsersUpdate,
  Permission.UsersDelete,
  Permission.UsersRoleAssign,
  Permission.UsersSessionsRevoke,
  Permission.TeamsDelete,
];

export const ROLE_PERMISSIONS: Record<GlobalRole, readonly Permission[]> = {
  USER: [],
  MODERATOR: MODERATOR_PERMISSIONS,
  ADMIN: ADMIN_PERMISSIONS,
  SUPERADMIN: Object.values(Permission),
};

export function hasPermission(
  role: GlobalRole,
  permission: Permission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canManage(actor: GlobalRole, target: GlobalRole): boolean {
  return ROLE_RANK[actor] > ROLE_RANK[target];
}

export function assignableRoles(actor: GlobalRole): GlobalRole[] {
  if (actor === GlobalRole.SUPERADMIN) return Object.values(GlobalRole);
  if (actor === GlobalRole.ADMIN) return [GlobalRole.USER, GlobalRole.MODERATOR];
  return [];
}
