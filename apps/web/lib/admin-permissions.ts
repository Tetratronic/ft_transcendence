
import type { GlobalRole } from "./moderation-permissions";
export { roleLabels } from "./moderation-permissions";
export type { GlobalRole } from "./moderation-permissions";

export const PERMISSIONS = [
  "admin.access",
  "stats.read",
  "users.read",
  "users.read.sensitive",
  "users.create",
  "users.update",
  "users.delete",
  "users.ban",
  "users.role.assign",
  "users.sessions.revoke",
  "audit.read",
  "content.moderate",
  "teams.manage",
  "teams.delete",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const permissionLabels: Record<Permission, string> = {
  "admin.access": "Access Admin Dashboard",
  "stats.read": "View Statistics",
  "users.read": "View Users",
  "users.read.sensitive": "View Sensitive User Data",
  "users.create": "Create Users",
  "users.update": "Update Users",
  "users.delete": "Delete Users",
  "users.ban": "Ban Users",
  "users.role.assign": "Assign User Roles",
  "users.sessions.revoke": "Revoke User Sessions",
  "audit.read": "View Audit Logs",
  "content.moderate": "Moderate Content",
  "teams.manage": "Manage Teams",
  "teams.delete": "Delete Teams",
};

export function hasPermission(
  permissions: readonly string[] | null | undefined,
  permission: Permission,
): boolean {
  return permissions?.includes(permission) ?? false;
}

export function canManageRole(
  actor: GlobalRole,
  target: GlobalRole,
): boolean {
  const rank: Record<GlobalRole, number> = {
    USER: 0,
    MODERATOR: 1,
    ADMIN: 2,
    SUPERADMIN: 3,
  };

  return rank[actor] > rank[target];
}
