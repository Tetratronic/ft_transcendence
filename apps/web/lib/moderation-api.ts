import { apiFetch } from "./api-client";
import { ApiError, type AuthorProfile } from "./posts-api";
import type { GlobalRole } from "./moderation-permissions";

export type ModerationUser = {
  id: string;
  username: string;
  role: GlobalRole;
  bannedAt: string | null;
  banReason: string | null;
};
export type ManagedUser = ModerationUser & {
  email: string | null;
  createdAt: string;
  profile: (AuthorProfile & { id: string }) | null;
};
export type UsersPage = {
  data: ManagedUser[];
  page: number;
  totalPages: number;
  total: number;
};
export type AdminStats = {
  users: number;
  banned: number;
  staff: number;
  posts: number;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, options);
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

export function getManagedUsers(params: URLSearchParams, signal?: AbortSignal) {
  return request<UsersPage>(`/users?${params}`, { signal });
}
export function getAdminStats(signal?: AbortSignal) {
  return request<AdminStats>("/users/stats", { signal });
}
export function getModerationUser(id: string, signal?: AbortSignal) {
  return request<ModerationUser>(
    `/users/${encodeURIComponent(id)}/moderation`,
    { signal },
  );
}
export function setUserBan(id: string, banned: boolean, reason?: string) {
  return request<ManagedUser>(`/users/${encodeURIComponent(id)}/ban`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ banned, ...(reason && { reason }) }),
  });
}
export function setUserRole(id: string, role: GlobalRole) {
  return request<ManagedUser>(`/users/${encodeURIComponent(id)}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}
