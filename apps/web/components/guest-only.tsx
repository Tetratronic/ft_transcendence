"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";

export function GuestOnly({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiFetch("/auth/me", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
    })
      .then((response) => {
        if (!active) return;
        if (response.ok) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setIsGuest(true);
        }
      })
      .catch(() => {
        if (active) setIsGuest(true);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  if (!isGuest) {
    return (
      <main className="dark grid min-h-dvh place-items-center bg-background text-muted-foreground">
        <p role="status" className="text-sm">Checking your session…</p>
      </main>
    );
  }

  return children;
}
