"use client";

import { useState, type ReactNode } from "react";
import type { CtfEvent } from "./ctf.types";
import {
  dateFormat,
  dayFormat,
  formatCountdown,
  formatDuration,
  initials,
  monthFormat,
} from "./formatters";
import styles from "./ctf.module.css";

function Chip({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  const colors = accent
    ? "border-accent/40 bg-accent-soft text-accent"
    : "border-border text-fg-muted";

  return (
    <span className={`${styles.meta} inline-flex items-center border px-1.5 py-0.5 ${colors}`}>
      {children}
    </span>
  );
}

function EventLogo({ event }: { event: CtfEvent }) {
  const [failed, setFailed] = useState(false);

  if (!event.logo || failed) {
    return (
      <div
        aria-hidden="true"
        className={`${styles.logoFallback} grid size-12 shrink-0 place-items-center rounded-md border border-border-strong font-mono text-[11px] font-semibold text-accent`}
      >
        {initials(event.title)}
      </div>
    );
  }

  return (
    // External event logos can come from hosts outside our image optimizer configuration.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={event.logo}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-md border border-border-strong bg-white/90 object-contain p-1"
    />
  );
}

function EventFacts({ event }: { event: CtfEvent }) {
  return (
    <dl className={`${styles.meta} mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4`}>
      <div className="bg-bg p-2.5">
        <dt className="text-fg-muted">Starts</dt>
        <dd className="mt-1 normal-case tracking-normal text-fg">
          <time dateTime={event.start}>{dateFormat.format(new Date(event.start))}</time>
        </dd>
      </div>
      <div className="bg-bg p-2.5">
        <dt className="text-fg-muted">Ends</dt>
        <dd className="mt-1 normal-case tracking-normal text-fg">
          <time dateTime={event.finish}>{dateFormat.format(new Date(event.finish))}</time>
        </dd>
      </div>
      <div className="bg-bg p-2.5">
        <dt className="text-fg-muted">Duration</dt>
        <dd className="mt-1 text-fg">{formatDuration(event.durationHours)}</dd>
      </div>
      <div className="bg-bg p-2.5">
        <dt className="text-fg-muted">Teams registered</dt>
        <dd className="mt-1 text-fg">{event.participants}</dd>
      </div>
    </dl>
  );
}

export function CtfCard({ event, now }: { event: CtfEvent; now: number | null }) {
  const [open, setOpen] = useState(false);
  const start = new Date(event.start);
  const isLive = event.status === "live";
  const detailsId = `ctf-${event.id}-details`;
  const venue = event.onsite
    ? `On-site${event.location ? ` · ${event.location}` : ""}`
    : "Online";

  return (
    <article className="surface overflow-hidden">
      <div className={`${styles.meta} flex items-center justify-between gap-3 border-b border-border bg-white/[.012] px-4 py-2 text-fg-muted sm:px-5`}>
        <span className="truncate">CTF-{event.id} / {event.format}</span>
        {now !== null && (
          <span className={isLive ? "text-accent" : undefined}>
            {isLive
              ? `● Live · ends in ${formatCountdown(event.finish, now)}`
              : `Starts in ${formatCountdown(event.start, now)}`}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5">
        <header className="flex items-start gap-4">
          <div
            className="hidden shrink-0 border border-border bg-bg px-2 py-1.5 text-center sm:block"
            aria-hidden="true"
          >
            <span className="block text-xl font-semibold leading-none">
              {dayFormat.format(start)}
            </span>
            <span className={`${styles.microLabel} mt-1 block leading-none text-accent`}>
              {monthFormat.format(start)}
            </span>
          </div>
          <EventLogo key={event.logo} event={event} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[.95rem] font-semibold leading-6 text-fg">
              {event.title}
            </h2>
            <p className="mt-0.5 truncate text-xs text-fg-muted">
              {event.organizers.length
                ? `by ${event.organizers.join(", ")}`
                : "Organizer unknown"}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {isLive && <Chip accent>Live</Chip>}
              <Chip>{event.format}</Chip>
              <Chip>{venue}</Chip>
              <Chip>{event.restrictions}</Chip>
              {event.weight > 0 && <Chip>Weight {event.weight.toFixed(2)}</Chip>}
            </div>
          </div>
        </header>

        <EventFacts event={event} />

        {event.description && (
          <div className="mt-4">
            <p
              id={detailsId}
              className={`max-w-[80ch] whitespace-pre-line break-words text-sm leading-6 text-fg-secondary ${open ? "" : "line-clamp-3"}`}
            >
              {event.description}
            </p>
          </div>
        )}

        <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {event.description && (
            <button
              type="button"
              className="button-quiet"
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => setOpen((previous) => !previous)}
            >
              {open ? "Hide details" : "Details"}
            </button>
          )}
          <a
            href={event.ctftimeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button-secondary ml-auto"
          >
            CTFtime
          </a>
          {event.url && (
            <a
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
              className="button-primary"
            >
              Event site
            </a>
          )}
        </footer>
      </div>
    </article>
  );
}
