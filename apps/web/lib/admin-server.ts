import { cache } from "react";
import { cookies } from "next/headers";
import { SERVER_API_URL } from "./api";
import { getAdminSession } from "./admin-session";

export const requireAdminSession = cache(async () => {
  const token = (await cookies()).get("access_token")?.value;
  if (!token) return null;
  return getAdminSession(SERVER_API_URL, `access_token=${token}`);
});

export async function serverAdminFetch(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get("access_token")?.value;
  if (!token) return null;
  const headers = new Headers(init.headers);
  headers.set("Cookie", `access_token=${token}`);
  return fetch(`${SERVER_API_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
}

export async function getServerAdminJson<T>(path: string): Promise<T | null> {
  const response = await serverAdminFetch(path);
  if (!response?.ok) return null;
  return response.json() as Promise<T>;
}
