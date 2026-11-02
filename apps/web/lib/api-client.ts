import { API_URL } from "./api";
import { authClient } from "./auth-client";

/** Better Auth owns session expiry and renewal; no separate JWT refresh flow. */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(`${API_URL}${path}`, { ...options, credentials: "include", cache: "no-store" });
}
export async function logoutSession(): Promise<void> {
  const { error } = await authClient.signOut();
  if (error) throw new Error(error.message ?? "Unable to sign out. Please try again.");
}
