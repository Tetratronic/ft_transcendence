"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CalendarDays, CircleAlert, Clock3, RefreshCw, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EventCard, EventSkeleton } from "./event-card";
import type { CtfListResponse } from "./types";

type Status = "upcoming" | "live" | "all";
type FeedResult = { key: string; data: CtfListResponse | null; error: string | null };
const WINDOWS = [7, 30, 90].map((days) => ({ value: String(days), label: `Next ${days} days` }));
const VENUES = [{ value: "any", label: "Any venue" }, { value: "online", label: "Online only" }, { value: "onsite", label: "On-site only" }];
const STATUSES = [{ value: "upcoming", label: "Upcoming" }, { value: "live", label: "Live now" }, { value: "all", label: "All events" }] as const;

function FilterSelect({ id, label, value, items, onChange }: {
  id: string;
  label: string;
  value: string;
  items: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(next) => { if (next !== null) onChange(next); }}>
        <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false} className="dark app-theme">
          <SelectGroup>{items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export default function CtfsPage() {
  const router = useRouter();
  const [days, setDays] = useState("30");
  const [status, setStatus] = useState<Status>("upcoming");
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("any");
  const [venue, setVenue] = useState("any");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<FeedResult | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const requestKey = `${days}:${attempt}`;
  const loading = result?.key !== requestKey;
  const data = result?.data;
  const error = loading ? null : result?.error;
  const ready = !loading && !error;

  useEffect(() => {
    // Start the clock after hydration; keep countdowns current once a minute.
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`/ctfs?status=all&days=${days}&limit=200`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) { router.replace("/login"); return; }
        if (!response.ok) throw new Error(response.status === 503 ? "CTFtime is unreachable right now." : `Request failed (${response.status}).`);
        const data = await response.json() as CtfListResponse;
        if (!controller.signal.aborted) setResult({ key: requestKey, data, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, data: null, error: error instanceof Error ? error.message : "Could not load events." });
      });
    return () => controller.abort();
  }, [days, requestKey, router]);

  const events = useMemo(() => data?.events ?? [], [data]);
  const formats = useMemo(() => [
    { value: "any", label: "Any format" },
    ...Array.from(new Set(events.map((event) => event.format))).sort().map((value) => ({ value, label: value })),
  ], [events]);
  const counts = {
    live: events.filter((event) => event.status === "live").length,
    upcoming: events.filter((event) => event.status === "upcoming").length,
    onsite: events.filter((event) => event.onsite).length,
  };
  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    return events.filter((event) =>
      (status === "all" || event.status === status) &&
      (format === "any" || event.format === format) &&
      (venue === "any" || event.onsite === (venue === "onsite")) &&
      (!search || [event.title, event.location ?? "", ...event.organizers].some((text) => text.toLowerCase().includes(search)))
    );
  }, [events, status, format, venue, query]);
  const filtered = query !== "" || format !== "any" || venue !== "any";
  const refresh = () => setAttempt((value) => value + 1);
  const resetFilters = () => { setQuery(""); setFormat("any"); setVenue("any"); setStatus("all"); };

  return (
    <main className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="outline"><CalendarDays aria-hidden="true" />CTFtime calendar</Badge>
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw data-icon="inline-start" />{loading ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Find your next challenge.</h1>
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">Discover live and upcoming Capture the Flag competitions. Pick an event, gather your team, and put your skills to the test.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {([["Live now", counts.live], ["Upcoming", counts.upcoming], ["On-site", counts.onsite]] as const).map(([label, count]) => (
            <Card key={label} size="sm">
              <CardHeader className="gap-2">
                <CardDescription>{label}</CardDescription>
                <CardTitle><p className="text-2xl tabular-nums">{ready ? count : "—"}</p></CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </header>

      <Card role="region" aria-label="Filter events">
        <CardHeader>
          <CardTitle><h2>Explore events</h2></CardTitle>
          <CardDescription>Find a competition that fits your schedule.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ToggleGroup aria-label="Event status" value={[status]} onValueChange={(values) => { if (values.length) setStatus(values[0] as Status); }} variant="outline" spacing={0}>
            {STATUSES.map((item) => <ToggleGroupItem key={item.value} value={item.value}>{item.label}</ToggleGroupItem>)}
          </ToggleGroup>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="ctf-search">Search events</FieldLabel>
              <InputGroup>
                <InputGroupInput id="ctf-search" type="search" placeholder="Event, organizer, or city…" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
                <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
                {query && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => setQuery("")}><X /></InputGroupButton></InputGroupAddon>}
              </InputGroup>
            </Field>
            <FieldGroup className="grid gap-3 sm:grid-cols-3">
              <FilterSelect id="ctf-format" label="Format" value={format} items={formats} onChange={setFormat} />
              <FilterSelect id="ctf-venue" label="Venue" value={venue} items={VENUES} onChange={setVenue} />
              <FilterSelect id="ctf-window" label="Time window" value={days} items={WINDOWS} onChange={(value) => { setDays(value); refresh(); }} />
            </FieldGroup>
          </FieldGroup>
        </CardContent>
      </Card>

      <section aria-labelledby="events-heading" aria-busy={loading} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2" role="status">
            <h2 id="events-heading" className="text-sm font-medium">{loading ? "Loading events…" : error ? "Feed unavailable" : `${visible.length} of ${events.length} events`}</h2>
            {ready && filtered && <Button variant="ghost" size="xs" onClick={resetFilters}>Reset filters<X data-icon="inline-end" /></Button>}
          </div>
          <span className="text-xs text-muted-foreground">Times in your local timezone</span>
        </div>
        {ready && data?.stale && (
          <Alert role="status"><Clock3 /><AlertTitle>Showing the last saved calendar</AlertTitle><AlertDescription>CTFtime did not respond. These events may be out of date.</AlertDescription></Alert>
        )}
        {loading && [0, 1, 2].map((index) => <EventSkeleton key={index} />)}
        {error && (
          <Alert variant="destructive">
            <CircleAlert /><AlertTitle>Couldn’t load events</AlertTitle>
            <AlertDescription><p>{error}</p><Button variant="outline" size="sm" onClick={refresh}>Try again<RefreshCw data-icon="inline-end" /></Button></AlertDescription>
          </Alert>
        )}
        {ready && visible.length === 0 && (
          <Empty className="border py-12">
            <EmptyHeader><EmptyMedia variant="icon"><Search /></EmptyMedia><EmptyTitle>No events match</EmptyTitle><EmptyDescription>Try another status, reset your filters, or choose a wider time window.</EmptyDescription></EmptyHeader>
            <EmptyContent><Button variant="outline" onClick={resetFilters}>Reset filters</Button></EmptyContent>
          </Empty>
        )}
        {ready && visible.map((event) => <EventCard key={event.id} event={event} now={now} />)}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <Button variant="link" size="sm" render={<a href="https://ctftime.org" target="_blank" rel="noopener noreferrer" />} nativeButton={false} role="link">Data from CTFtime<ArrowUpRight data-icon="inline-end" /></Button>
        {data && ready && <span>Updated {new Date(data.fetchedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>}
      </footer>
    </main>
  );
}
