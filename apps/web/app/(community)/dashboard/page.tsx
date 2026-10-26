"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { AppShellAction } from "@/components/app-shell";
import { CommunityFeed } from "@/components/community-feed";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, logoutSession } from "@/lib/api-client";

type User = { id: string; username: string; email: string | null; twoFactorEnabled: boolean };

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch("/auth/me", { signal: controller.signal })
      .then((response) => {
        if (response.status === 401) {
          if (!controller.signal.aborted) router.replace("/login");
          return null;
        }
        if (!response.ok) throw new Error("Unable to load your session.");
        return response.json() as Promise<User>;
      })
      .then((session) => { if (!controller.signal.aborted) setUser(session); })
      .catch(() => { if (!controller.signal.aborted) setAuthError("Unable to load your session. Please reload to try again."); });
    return () => controller.abort();
  }, [router]);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logoutSession();
      router.replace("/login");
      router.refresh();
    } catch {
      setAuthError("Unable to sign out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <>
      <AppShellAction>{user ? <Button variant="ghost" size="sm" disabled={signingOut} onClick={logout}><LogOut data-icon="inline-start" /><span className="hidden sm:inline">{signingOut ? "Signing out…" : "Sign out"}</span><span className="sr-only sm:hidden">Sign out</span></Button> : undefined}</AppShellAction>
      <main className="min-w-0 flex-1">
        {authError && <div className="p-4"><Alert variant="destructive"><AlertDescription>{authError}</AlertDescription></Alert></div>}
        {user ? <CommunityFeed user={user} /> : !authError && (
          <div role="status" className="flex flex-col gap-6 p-6">
            <p className="text-sm text-muted-foreground">Checking your session…</p>
            <Skeleton className="h-8 w-3/4" /><Skeleton className="h-24 w-full" /><Skeleton className="h-48 w-full" />
          </div>
        )}
      </main>
    </>
  );
}
