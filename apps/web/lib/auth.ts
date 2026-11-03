import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SERVER_API_URL } from "@/lib/api";
import type { authClient } from "@/lib/auth-client";

type Session = typeof authClient.$Infer.Session;

export async function requireAuthenticated(): Promise<void> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) redirect("/login");

  const response = await fetch(`${SERVER_API_URL}/auth/get-session`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (response.status === 401 || response.status === 403) redirect("/login");
  if (!response.ok) throw new Error("Unable to verify your session. Please try again.");
  const session: Session | null = await response.json();
  if (!session?.user.emailVerified) redirect("/login");
}

export async function redirectIfAuthenticated(): Promise<void> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return;

  let authenticated = false;
  try {
    const response = await fetch(`${SERVER_API_URL}/auth/get-session`, {
      headers: { Cookie: cookieHeader },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return;
    const session: Session | null = await response.json();
    authenticated = session?.user.emailVerified === true;
  } catch {
    // Keep authentication forms accessible when the API cannot be reached.
    return;
  }

  if (authenticated) redirect("/dashboard");
}
