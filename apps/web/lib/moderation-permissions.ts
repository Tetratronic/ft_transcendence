export type GlobalRole = "USER" | "MODERATOR" | "ADMIN";

const rank: Record<GlobalRole, number> = {
  USER: 0,
  MODERATOR: 1,
  ADMIN: 2,
};
export const roleLabels: Record<GlobalRole, string> = {
  USER: "Member",
  MODERATOR: "Moderator",
  ADMIN: "Admin",
};

export function canModerateContent(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN";
}

export function canAccessAdmin(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN";
}

export function canManageTeams(role: unknown): boolean {
  return role === "MODERATOR" || role === "ADMIN";
}

export function canDeleteTeams(role: unknown): boolean {
  return role === "ADMIN";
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
