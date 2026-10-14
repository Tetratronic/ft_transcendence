"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession, type SessionState } from "@/lib/session";

/** Use in protected client pages: redirects to /login once the session is known to be missing. */
export function useRequireAuth(): SessionState {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (session.status === "unauthenticated") router.replace("/login");
  }, [session.status, router]);

  return session;
}

/** Neutral placeholder rendered instead of protected content while the session is unresolved. */
export function SessionPending() {
  return (
    <main className="site-grid grid min-h-[100dvh] place-items-center" aria-busy="true">
      <p className="mono-label">Verifying session…</p>
    </main>
  );
}
