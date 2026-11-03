"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function GuestOnly({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isPending, error } = authClient.useSession();
  const authenticated = !error && session?.user.emailVerified === true;

  useEffect(() => {
    if (!isPending && authenticated) {
      router.replace("/dashboard");
      router.refresh();
    }
  }, [authenticated, isPending, router]);

  if (isPending || authenticated) {
    return (
      <main className="grid min-h-[100dvh] place-items-center">
        <p role="status" className="text-fg-secondary">Checking your session…</p>
      </main>
    );
  }

  return children;
}
