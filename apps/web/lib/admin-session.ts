import type { CurrentUser } from "@/hooks/use-current-user";

/** Called by the server page before any dashboard UI is rendered. */
export async function getAdminSession(
  baseUrl: string,
  cookie: string,
  request: typeof fetch = fetch,
): Promise<CurrentUser | null> {
  if (!cookie) return null;
  try {
    const response = await request(`${baseUrl}/auth/me`, {
      headers: { Cookie: cookie },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    return user?.role === "SUPERADMIN" &&
      typeof user.id === "string" &&
      typeof user.username === "string"
      ? user
      : null;
  } catch {
    return null;
  }
}
