"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { getSession, useSession } from "@/lib/session";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { status } = useSession();
  const href = status === "authenticated" ? "/dashboard" : "/login";

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Session still resolving: wait for it instead of guessing the destination.
    if (status !== "loading" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void getSession().then((user) => router.push(user ? "/dashboard" : "/login"));
  }

  return (
    <Link href={href} onClick={handleClick} className="brand" aria-label="Transcendence home">
      <span className="brand-mark" aria-hidden="true"><span /></span>
      {!compact && <span>transcendence</span>}
    </Link>
  );
}
