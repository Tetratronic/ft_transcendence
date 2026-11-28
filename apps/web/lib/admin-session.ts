import type { GlobalRole, Permission } from "./admin-permissions";

export type AdminSession = {
  id: string;
  username: string;
  role: GlobalRole;
  permissions: Permission[];
};

export async function getAdminSession(
  baseUrl: string,
  cookie: string,
  request: typeof fetch = fetch,
): Promise<AdminSession | null> {
  if (!cookie) return null;
  try {
    const response = await request(`${baseUrl}/admin/me`, {
      headers: { Cookie: cookie },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    return typeof user?.id === "string" &&
      typeof user?.username === "string" &&
      Array.isArray(user?.permissions)
      ? user
      : null;
  } catch {
    return null;
  }
}
