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

    apiFetch("/users/me", {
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
      <main className="grid min-h-[100dvh] place-items-center">
        <p role="status" className="text-fg-secondary">Checking your session…</p>
      </main>
    );
  }

  return children;
}
