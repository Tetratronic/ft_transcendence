export type GlobalRole = "USER" | "MODERATOR" | "ADMIN";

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
