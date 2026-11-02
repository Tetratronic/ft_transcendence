import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SERVER_API_URL } from "@/lib/api";

export async function requireAuthenticated(): Promise<void> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) redirect("/login");

  const response = await fetch(`${SERVER_API_URL}/users/me`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (response.status === 401 || response.status === 403) redirect("/login");
  if (!response.ok) throw new Error("Unable to verify your session. Please try again.");
}

export async function redirectIfAuthenticated(): Promise<void> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return;

  let authenticated = false;
  try {
    const response = await fetch(`${SERVER_API_URL}/users/me`, {
      headers: { Cookie: cookieHeader },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    authenticated = response.ok;
  } catch {
    // Keep authentication forms accessible when the API cannot be reached.
    return;
  }

  if (authenticated) redirect("/dashboard");
}
