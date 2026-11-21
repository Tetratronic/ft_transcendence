export type GlobalRole = "USER" | "MODERATOR" | "ADMIN" | "SUPERADMIN";

const rank: Record<GlobalRole, number> = {
  USER: 0,
  MODERATOR: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
};
export const roleLabels: Record<GlobalRole, string> = {
  USER: "Member",
  MODERATOR: "Moderator",
  ADMIN: "Admin",
  SUPERADMIN: "Superadmin",
};

export function canModerateContent(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN" || role === "SUPERADMIN";
}

export function canAccessAdmin(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN" || role === "SUPERADMIN";
}

export function canManageTeams(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN" || role === "SUPERADMIN";
}

export function canDeleteTeams(role: unknown): boolean {
  return role === "ADMIN" || role === "SUPERADMIN";
}

export function canBanUser(
  actor: { id: string; role: GlobalRole } | null,
  target: { id: string; role: GlobalRole },
): boolean {
  return Boolean(
    actor &&
    actor.id !== target.id &&
    actor.role !== "USER" &&
    rank[actor.role] > rank[target.role],
  );
}
