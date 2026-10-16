"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { CtfEventList } from "@/features/ctfs/ctf-event-list";
import { CtfFilters } from "@/features/ctfs/ctf-filters";
import { CtfHeader } from "@/features/ctfs/ctf-header";
import type { CtfFilterValues } from "@/features/ctfs/ctf.types";
import { filterEvents } from "@/features/ctfs/events";
import { syncTimeFormat } from "@/features/ctfs/formatters";
import { useCtfs } from "@/features/ctfs/use-ctfs";
import styles from "@/features/ctfs/ctf.module.css";
import { API_URL } from "@/lib/api";

export default function CtfsPage() {
  const router = useRouter();
  const feed = useCtfs();
  const [filters, setFilters] = useState<CtfFilterValues>({
    tab: "upcoming",
    query: "",
    format: "any",
    venue: "any",
  });
  const visibleEvents = useMemo(
    () => filterEvents(feed.events, filters),
    [feed.events, filters],
  );

  async function logout() {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    router.replace("/login");
    router.refresh();
  }

  const ready = feed.state === "ready";
  const eventSummary = ready
    ? `${visibleEvents.length} of ${feed.events.length} events`
    : feed.state === "loading" ? "Fetching CTFtime…" : "Feed unavailable";

  return (
    <AppShell
      action={
        <button type="button" onClick={logout} className="button-quiet">
          Disconnect
        </button>
      }
    >
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,1100px)] py-7 sm:py-10">
          <CtfHeader stats={feed.stats} ready={ready} />
          <CtfFilters
            values={filters}
            onChange={setFilters}
            days={feed.days}
            onDaysChange={feed.changeDays}
            formats={feed.formats}
            stats={feed.stats}
            loading={feed.state === "loading"}
            ready={ready}
            onRefresh={feed.refresh}
          />

          <div
            className={`${styles.meta} mt-5 flex items-center justify-between gap-4 px-1 text-fg-muted`}
            aria-live="polite"
          >
            <span>{eventSummary}</span>
            {feed.data && (
              <span>Synced {syncTimeFormat.format(new Date(feed.data.fetchedAt))}</span>
            )}
          </div>

          {feed.data?.stale && ready && (
            <p
              role="status"
              className="mt-3 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-xs text-fg-secondary"
            >
              CTFtime did not respond, so this is the last cached list.
              It may be slightly out of date.
            </p>
          )}

          <CtfEventList
            events={visibleEvents}
            state={feed.state}
            error={feed.error}
            now={feed.now}
            onRetry={feed.refresh}
          />

          <p className={`${styles.meta} mt-8 text-center text-fg-muted`}>
            Data from{" "}
            <a
              href="https://ctftime.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              CTFtime.org
            </a>
          </p>
        </div>
      </main>
    </AppShell>
  );
}
