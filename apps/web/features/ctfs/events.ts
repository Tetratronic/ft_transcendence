import type { CtfEvent, CtfFilterValues, CtfStats } from "./ctf.types";

/** Reclassify cached events as time passes, and remove finished competitions. */
export function getCurrentEvents(events: CtfEvent[], now: number): CtfEvent[] {
  return events
    .filter((event) => Date.parse(event.finish) > now)
    .map((event): CtfEvent => ({
      ...event,
      status: Date.parse(event.start) <= now ? "live" : "upcoming",
    }));
}

export function getEventStats(events: CtfEvent[]): CtfStats {
  return {
    live: events.filter((event) => event.status === "live").length,
    upcoming: events.filter((event) => event.status === "upcoming").length,
    onsite: events.filter((event) => event.onsite).length,
  };
}

export function filterEvents(events: CtfEvent[], filters: CtfFilterValues) {
  const query = filters.query.trim().toLowerCase();

  return events.filter((event) => {
    if (filters.tab !== "all" && event.status !== filters.tab) return false;
    if (filters.format !== "any" && event.format !== filters.format) return false;
    if (filters.venue === "online" && event.onsite) return false;
    if (filters.venue === "onsite" && !event.onsite) return false;
    if (!query) return true;

    return [event.title, event.location ?? "", ...event.organizers].some((value) =>
      value.toLowerCase().includes(query),
    );
  });
}
