import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SERVER_API_URL } from "@/lib/api";

export async function requireAuthenticated(): Promise<void> {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) redirect("/login");

  let authenticated = false;
  try {
    const response = await fetch(`${SERVER_API_URL}/auth/me`, {
      headers: { Cookie: `access_token=${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    authenticated = response.ok;
  } catch {
  }

  if (!authenticated) redirect("/login");
}

export async function redirectIfAuthenticated(): Promise<void> {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) return;

  let authenticated = false;
  try {
    const response = await fetch(`${SERVER_API_URL}/auth/me`, {
      headers: { Cookie: `access_token=${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    authenticated = response.ok;
  } catch {
    return;
  }

  if (authenticated) redirect("/dashboard");
}
