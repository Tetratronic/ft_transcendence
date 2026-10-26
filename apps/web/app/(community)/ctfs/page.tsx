"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShellAction } from "@/components/app-shell";
import { apiFetch, logoutSession } from "@/lib/api-client";

/* Mirrors CtfListResponse in apps/api/src/ctf/ctf.types.ts */
type CtfStatus = "live" | "upcoming";
type CtfEvent = {
  id: number;
  title: string;
  url: string | null;
  ctftimeUrl: string;
  start: string;
  finish: string;
  status: CtfStatus;
  format: string;
  onsite: boolean;
  location: string | null;
  weight: number;
  participants: number;
  logo: string | null;
  organizers: string[];
  restrictions: string;
  durationHours: number;
  description: string;
};
type CtfListResponse = { source: "CTFtime"; fetchedAt: string; stale: boolean; events: CtfEvent[] };

type Tab = "upcoming" | "live" | "all";
type Venue = "any" | "online" | "onsite";
type LoadState = "loading" | "ready" | "error";

const WINDOWS = [7, 30, 90] as const;
const TABS: { id: Tab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live now" },
  { id: "all", label: "All" },
];

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { day: "2-digit" });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: "short" });

function formatDuration(hours: number) {
  if (hours <= 0) return "—";
  if (hours < 48) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days}d ${rest}h` : `${days}d`;
}

function formatCountdown(target: string, now: number) {
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return "now";
  const minutes = Math.floor(diff / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(minutes, 1)}m`;
}

function initials(title: string) {
  return title.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "CTF";
}

function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" }) {
  return (
    <span className={`inline-flex items-center border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[.08em] ${tone === "accent" ? "border-accent/40 bg-accent-soft text-accent" : "border-border text-fg-muted"}`}>
      {children}
    </span>
  );
}

function EventLogo({ event }: { event: CtfEvent }) {
  const [failed, setFailed] = useState(false);
  if (!event.logo || failed) {
    return <div aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-md border border-border-strong bg-[linear-gradient(145deg,var(--surface-raised),var(--accent-soft))] font-mono text-[11px] font-semibold text-accent">{initials(event.title)}</div>;
  }
  return (
    // CTFtime logos come from arbitrary hosts; next/image would need every host whitelisted.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={event.logo} alt="" width={48} height={48} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-12 shrink-0 rounded-md border border-border-strong bg-white/90 object-contain p-1" />
  );
}

function CtfCard({ event, now }: { event: CtfEvent; now: number | null }) {
  const [open, setOpen] = useState(false);
  const start = new Date(event.start);
  const finish = new Date(event.finish);
  const isLive = event.status === "live";
  const detailsId = `ctf-${event.id}-details`;

  return (
    <article className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-white/[.012] px-4 py-2 font-mono text-[9px] uppercase tracking-[.1em] text-fg-muted sm:px-5">
        <span className="truncate">CTF-{event.id} / {event.format}</span>
        {now !== null && (
          <span className={isLive ? "text-accent" : undefined}>
            {isLive ? `● Live · ends in ${formatCountdown(event.finish, now)}` : `Starts in ${formatCountdown(event.start, now)}`}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5">
        <header className="flex items-start gap-4">
          <div className="hidden shrink-0 border border-border bg-[#080b09] px-2 py-1.5 text-center sm:block" aria-hidden="true">
            <span className="block text-xl font-semibold leading-none">{dayFormat.format(start)}</span>
            <span className="mt-1 block font-mono text-[8px] uppercase leading-none text-accent">{monthFormat.format(start)}</span>
          </div>
          <EventLogo event={event} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[.95rem] font-semibold leading-6 text-fg">{event.title}</h2>
            <p className="mt-0.5 truncate text-xs text-fg-muted">
              {event.organizers.length ? `by ${event.organizers.join(", ")}` : "Organizer unknown"}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {isLive && <Chip tone="accent">Live</Chip>}
              <Chip>{event.format}</Chip>
              <Chip>{event.onsite ? `On-site${event.location ? ` · ${event.location}` : ""}` : "Online"}</Chip>
              <Chip>{event.restrictions}</Chip>
              {event.weight > 0 && <Chip>Weight {event.weight.toFixed(2)}</Chip>}
            </div>
          </div>
        </header>

        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border font-mono text-[9px] uppercase tracking-[.08em] sm:grid-cols-4">
          <div className="bg-bg p-2.5"><dt className="text-fg-muted">Starts</dt><dd className="mt-1 normal-case tracking-normal text-fg"><time dateTime={event.start}>{dateFormat.format(start)}</time></dd></div>
          <div className="bg-bg p-2.5"><dt className="text-fg-muted">Ends</dt><dd className="mt-1 normal-case tracking-normal text-fg"><time dateTime={event.finish}>{dateFormat.format(finish)}</time></dd></div>
          <div className="bg-bg p-2.5"><dt className="text-fg-muted">Duration</dt><dd className="mt-1 text-fg">{formatDuration(event.durationHours)}</dd></div>
          <div className="bg-bg p-2.5"><dt className="text-fg-muted">Teams registered</dt><dd className="mt-1 text-fg">{event.participants}</dd></div>
        </dl>

        {event.description && (
          <div className="mt-4">
            <p id={detailsId} className={`max-w-[80ch] whitespace-pre-line break-words text-sm leading-6 text-fg-secondary ${open ? "" : "line-clamp-3"}`}>{event.description}</p>
          </div>
        )}

        <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {event.description && (
            <button type="button" className="button-quiet" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen((v) => !v)}>
              {open ? "Hide details" : "Details"}
            </button>
          )}
          <span className="flex-1" />
          <a href={event.ctftimeUrl} target="_blank" rel="noopener noreferrer" className="button-secondary">CTFtime</a>
          {event.url && <a href={event.url} target="_blank" rel="noopener noreferrer" className="button-primary">Event site</a>}
        </footer>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="surface animate-pulse p-5" aria-hidden="true">
      <div className="flex gap-4"><div className="size-12 rounded-md bg-surface-hover" /><div className="flex-1 space-y-2"><div className="h-4 w-2/3 rounded bg-surface-hover" /><div className="h-3 w-1/3 rounded bg-surface-hover" /></div></div>
      <div className="mt-5 h-12 rounded bg-surface-hover" />
    </div>
  );
}

export default function CtfsPage() {
  const router = useRouter();
  const [days, setDays] = useState<(typeof WINDOWS)[number]>(30);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("any");
  const [venue, setVenue] = useState<Venue>("any");
  const [state, setState] = useState<LoadState>("loading");
  const [data, setData] = useState<CtfListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Clock for countdowns; set after mount to avoid hydration mismatches.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    setError(null);
    apiFetch(`/ctfs?status=all&days=${days}&limit=200`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace("/login");
          return null;
        }
        if (!response.ok) throw new Error(response.status === 503 ? "CTFtime is unreachable right now." : `Request failed (${response.status}).`);
        return (await response.json()) as CtfListResponse;
      })
      .then((json) => {
        if (!json) return;
        setData(json);
        setState("ready");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load events.");
        setState("error");
      });
    return () => controller.abort();
  }, [days, reloadKey, router]);

  async function logout() {
    try {
      await logoutSession();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
      setState("error");
    }
  }

  const events = useMemo(() => data?.events ?? [], [data]);
  const formats = useMemo(() => Array.from(new Set(events.map((e) => e.format))).sort(), [events]);
  const stats = useMemo(() => ({
    live: events.filter((e) => e.status === "live").length,
    upcoming: events.filter((e) => e.status === "upcoming").length,
    onsite: events.filter((e) => e.onsite).length,
  }), [events]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (tab !== "all" && e.status !== tab) return false;
      if (format !== "any" && e.format !== format) return false;
      if (venue === "online" && e.onsite) return false;
      if (venue === "onsite" && !e.onsite) return false;
      if (!q) return true;
      return [e.title, e.location ?? "", ...e.organizers].some((v) => v.toLowerCase().includes(q));
    });
  }, [events, tab, format, venue, query]);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <>
      <AppShellAction>{<button type="button" onClick={logout} className="button-quiet">Disconnect</button>}</AppShellAction>
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,1100px)] py-7 sm:py-10">
          <header className="grid gap-7 border-b border-border pb-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="mono-label mb-3">Event intelligence / Source: CTFtime</p>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Capture the Flag <span className="text-accent">events.</span></h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">Live and upcoming competitions from the CTFtime calendar. Times are shown in your local timezone.</p>
            </div>
            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md bg-border">
              {([["Live", stats.live], ["Upcoming", stats.upcoming], ["On-site", stats.onsite]] as const).map(([label, value]) => (
                <div key={label} className="min-w-20 bg-surface px-4 py-3 text-right">
                  <p className="font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted">{label}</p>
                  <p className="mt-1 text-2xl font-semibold">{state === "ready" ? value : "–"}</p>
                </div>
              ))}
            </div>
          </header>

          <section aria-label="Filters" className="surface mt-6 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1" role="group" aria-label="Event status">
                {TABS.map((t) => (
                  <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={tab === t.id ? "button-primary" : "button-quiet"}>
                    {t.label}
                    {state === "ready" && t.id !== "all" && <span className="font-mono text-[10px] opacity-75">{t.id === "live" ? stats.live : stats.upcoming}</span>}
                  </button>
                ))}
              </div>
              <span className="flex-1" />
              <button type="button" className="button-secondary" onClick={refresh} disabled={state === "loading"}>Refresh</button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,170px))]">
              <div className="field">
                <label htmlFor="ctf-search">Search</label>
                <input id="ctf-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Event, organizer or city…" autoComplete="off" />
              </div>
              <div className="field">
                <label htmlFor="ctf-format">Format</label>
                <select id="ctf-format" value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option value="any">Any format</option>
                  {formats.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ctf-venue">Venue</label>
                <select id="ctf-venue" value={venue} onChange={(e) => setVenue(e.target.value as Venue)}>
                  <option value="any">Online &amp; on-site</option>
                  <option value="online">Online only</option>
                  <option value="onsite">On-site only</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ctf-window">Window</label>
                <select id="ctf-window" value={days} onChange={(e) => setDays(Number(e.target.value) as (typeof WINDOWS)[number])}>
                  {WINDOWS.map((d) => <option key={d} value={d}>Next {d} days</option>)}
                </select>
              </div>
            </div>
          </section>

          <div className="mt-5 flex items-center justify-between gap-4 px-1 font-mono text-[9px] uppercase tracking-[.1em] text-fg-muted" aria-live="polite">
            <span>{state === "ready" ? `${visible.length} of ${events.length} events` : state === "loading" ? "Fetching CTFtime…" : "Feed unavailable"}</span>
            {data && <span>Synced {new Date(data.fetchedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>}
          </div>

          {data?.stale && state === "ready" && (
            <p role="status" className="mt-3 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-xs text-fg-secondary">CTFtime did not respond, so this is the last cached list. It may be slightly out of date.</p>
          )}

          <section aria-label="CTF events" aria-busy={state === "loading"} className="mt-3 space-y-3">
            {state === "loading" && Array.from({ length: 3 }, (_, i) => <SkeletonCard key={i} />)}

            {state === "error" && (
              <div role="alert" className="surface p-6 text-center">
                <p className="text-sm font-semibold">Couldn’t load events</p>
                <p className="mt-1 text-xs text-fg-muted">{error}</p>
                <button type="button" className="button-secondary mt-4" onClick={refresh}>Try again</button>
              </div>
            )}

            {state === "ready" && visible.length === 0 && (
              <div className="surface p-6 text-center">
                <p className="text-sm font-semibold">No events match</p>
                <p className="mt-1 text-xs text-fg-muted">Try another tab, clear the search, or widen the time window.</p>
              </div>
            )}

            {state === "ready" && visible.map((event) => <CtfCard key={event.id} event={event} now={now} />)}
          </section>

          <p className="mt-8 text-center font-mono text-[9px] uppercase tracking-[.1em] text-fg-muted">
            Data from <a href="https://ctftime.org" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">CTFtime.org</a>
          </p>
        </div>
      </main>
    </>
  );
}
