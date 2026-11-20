import { apiFetch } from "./api-client";
import { ApiError } from "./posts-api";
import type { GlobalRole, Permission } from "./admin-permissions";

export type AdminProfile = {
  id: string;
  name: string | null;
  lastName: string | null;
  imageUrl: string | null;
  headline?: string | null;
  country?: string | null;
  bio?: string | null;
};

export type AdminUser = {
  id: string;
  username: string;
  role: GlobalRole;
  bannedAt: string | null;
  banReason: string | null;
  createdAt: string;
  email?: string;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  profile: AdminProfile | null;
};

export type AdminUserDetail = AdminUser & {
  updatedAt: string;
  _count: { posts: number; comments: number; likes: number };
  oauthAccounts?: { provider: string; createdAt: string }[];
  refreshTokens?: { id: string; createdAt: string; expiresAt: string }[];
};

export type UsersPage = {
  data: AdminUser[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminStats = {
  users: number;
  banned: number;
  verified: number;
  staff: number;
  posts: number;
  roles: Record<GlobalRole, number>;
};

export type RoleMatrix = {
  role: GlobalRole;
  roles: GlobalRole[];
  assignable: GlobalRole[];
  permissions: Record<GlobalRole, Permission[]>;
};

export type AuditEntry = {
  id: string;
  actorId: string;
  actorUsername: string;
  actorRole: GlobalRole;
  action: string;
  targetUserId: string | null;
  targetUsername: string | null;
  reason: string | null;
  metadata: unknown;
  ipAddress: string | null;
  createdAt: string;
};

export type AuditPage = {
  data: AuditEntry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CreateUserInput = {
  email: string;
  username: string;
  password: string;
  role?: GlobalRole;
  emailVerified?: boolean;
};

export type UpdateUserInput = {
  username?: string;
  email?: string;
  emailVerified?: boolean;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, init);
  if (!response.ok) {
    let message = "Could not complete this action. Please try again.";
    try {
      const body = await response.json();
      if (typeof body.message === "string") message = body.message;
      else if (Array.isArray(body.message)) message = body.message.join(" ");
    } catch {
      /* Use the fallback for non-JSON responses. */
    }
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

function json(method: "POST" | "PATCH" | "DELETE", body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function getAdminUsers(params: URLSearchParams, signal?: AbortSignal) {
  return request<UsersPage>(`/admin/users?${params}`, { signal });
}

export function getAdminStats(signal?: AbortSignal) {
  return request<AdminStats>("/admin/users/stats", { signal });
}

export function getRoleMatrix(signal?: AbortSignal) {
  return request<RoleMatrix>("/admin/users/roles", { signal });
}

export function getAdminUser(id: string, signal?: AbortSignal) {
  return request<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`, { signal });
}

export function createAdminUser(input: CreateUserInput) {
  return request<AdminUser>("/admin/users", json("POST", input));
}

export function updateAdminUser(id: string, input: UpdateUserInput) {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, json("PATCH", input));
}

export function deleteAdminUser(id: string, reason?: string) {
  return request<{ id: string; username: string }>(
    `/admin/users/${encodeURIComponent(id)}`,
    json("DELETE", { ...(reason?.trim() && { reason: reason.trim() }) }),
  );
}

export function setAdminUserRole(id: string, role: GlobalRole, reason?: string) {
  return request<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}/role`,
    json("PATCH", { role, ...(reason?.trim() && { reason: reason.trim() }) }),
  );
}

export function setAdminUserBan(id: string, banned: boolean, reason?: string) {
  return request<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}/ban`,
    json("PATCH", { banned, ...(reason?.trim() && { reason: reason.trim() }) }),
  );
}

export function revokeAdminUserSessions(id: string) {
  return request<{ revoked: number }>(
    `/admin/users/${encodeURIComponent(id)}/sessions/revoke`,
    { method: "POST" },
  );
}

export function getAuditLog(params: URLSearchParams, signal?: AbortSignal) {
  return request<AuditPage>(`/admin/audit?${params}`, { signal });
}
