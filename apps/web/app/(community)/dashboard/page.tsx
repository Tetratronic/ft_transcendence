"use client";

import { CommunityFeed } from "@/components/community-feed";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const { data: session, isPending, error } = authClient.useSession();
  const user = !isPending && !error && session?.user.emailVerified ? session.user : null;
  const authError = error ? "Unable to load your session. Please reload to try again." : null;

  return (
    <>
      <main className="min-w-0 flex-1">
        {authError && <div className="p-4"><Alert variant="destructive"><AlertDescription>{authError}</AlertDescription></Alert></div>}
        {user ? <CommunityFeed user={{ id: user.id, username: user.username ?? user.name }} /> : !authError && (
          <div role="status" className="flex flex-col gap-6 p-6">
            <p className="text-sm text-muted-foreground">Checking your session…</p>
            <Skeleton className="h-8 w-3/4" /><Skeleton className="h-24 w-full" /><Skeleton className="h-48 w-full" />
          </div>
        )}
      </main>
    </>
  );
}
