import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

export type SessionUser = { username: string; email: string | null; twoFactorEnabled: boolean };

export type SessionState =
  | { status: "loading"; user: null }
  | { status: "authenticated"; user: SessionUser }
  | { status: "unauthenticated"; user: null };

function fetchMe() {
  return fetch(`${API_URL}/auth/me`, { credentials: "include", cache: "no-store" });
}

/**
 * Resolves the current user. If the short-lived access token has expired,
 * tries the refresh token once before giving up.
 */
async function resolveSession(): Promise<SessionUser | null> {
  try {
    let response = await fetchMe();
    if (response.status === 401) {
      const refreshed = await fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" });
      if (!refreshed.ok) return null;
      response = await fetchMe();
    }
    return response.ok ? ((await response.json()) as SessionUser) : null;
  } catch {
    return null;
  }
}

// Deduplicates concurrent checks (e.g. logo + page guard) so only one
// /auth/me (and at most one /auth/refresh) is in flight. Nothing is cached
// after it settles, so login/logout are always reflected on the next check.
let inflight: Promise<SessionUser | null> | null = null;

export function getSession(): Promise<SessionUser | null> {
  inflight ??= resolveSession().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: "loading", user: null });

  useEffect(() => {
    let active = true;
    getSession().then((user) => {
      if (!active) return;
      setState(user ? { status: "authenticated", user } : { status: "unauthenticated", user: null });
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
