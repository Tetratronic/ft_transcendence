"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { API_URL } from "@/lib/api";
import type { CtfListResponse, CtfWindow, LoadState } from "./ctf.types";
import { getCurrentEvents, getEventStats } from "./events";

interface FeedState {
  status: LoadState;
  data: CtfListResponse | null;
  error: string | null;
}

function useCtfClock() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // Start after hydration so dates and countdowns use the browser's clock.
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, 60_000);
    };
    let timer = window.setTimeout(tick, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return now;
}

export function useCtfs() {
  const router = useRouter();
  const now = useCtfClock();
  const [days, setDays] = useState<CtfWindow>(30);
  const [reloadKey, setReloadKey] = useState(0);
  const [feed, setFeed] = useState<FeedState>({
    status: "loading",
    data: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `${API_URL}/ctfs?status=all&days=${days}&limit=200`,
          { credentials: "include", signal: controller.signal },
        );
        if (controller.signal.aborted) return;

        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          throw new Error(
            response.status === 503
              ? "CTFtime is unreachable right now."
              : `Request failed (${response.status}).`,
          );
        }

        const data = (await response.json()) as CtfListResponse;
        if (controller.signal.aborted) return;
        setFeed({ status: "ready", data, error: null });
      } catch (error) {
        if (controller.signal.aborted) return;
        setFeed((previous) => ({
          ...previous,
          status: "error",
          error: error instanceof Error ? error.message : "Could not load events.",
        }));
      }
    }

    void load();
    return () => controller.abort();
  }, [days, reloadKey, router]);

  function refresh() {
    setFeed((previous) => ({ ...previous, status: "loading", error: null }));
    setReloadKey((key) => key + 1);
  }

  function changeDays(nextDays: CtfWindow) {
    if (nextDays === days) return;
    setFeed((previous) => ({ ...previous, status: "loading", error: null }));
    setDays(nextDays);
  }

  const events = useMemo(() => {
    const fetchedEvents = feed.data?.events ?? [];
    return now === null ? fetchedEvents : getCurrentEvents(fetchedEvents, now);
  }, [feed.data, now]);
  const formats = useMemo(
    () => Array.from(new Set(events.map((event) => event.format))).sort(),
    [events],
  );
  const stats = useMemo(() => getEventStats(events), [events]);

  return {
    days,
    changeDays,
    refresh,
    now,
    events,
    formats,
    stats,
    state: feed.status,
    data: feed.data,
    error: feed.error,
  };
}
