import { CtfCard } from "./ctf-card";
import type { CtfEvent, LoadState } from "./ctf.types";

function SkeletonCard() {
  return (
    <div className="surface animate-pulse p-5" aria-hidden="true">
      <div className="flex gap-4">
        <div className="size-12 rounded-md bg-surface-hover" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-surface-hover" />
          <div className="h-3 w-1/3 rounded bg-surface-hover" />
        </div>
      </div>
      <div className="mt-5 h-12 rounded bg-surface-hover" />
    </div>
  );
}

interface CtfEventListProps {
  events: CtfEvent[];
  state: LoadState;
  error: string | null;
  now: number | null;
  onRetry: () => void;
}

export function CtfEventList({ events, state, error, now, onRetry }: CtfEventListProps) {
  return (
    <section
      aria-label="CTF events"
      aria-busy={state === "loading"}
      className="mt-3 space-y-3"
    >
      {state === "loading" && (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      )}

      {state === "error" && (
        <div role="alert" className="surface p-6 text-center">
          <p className="text-sm font-semibold">Couldn’t load events</p>
          <p className="mt-1 text-xs text-fg-muted">{error}</p>
          <button type="button" className="button-secondary mt-4" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {state === "ready" && events.length === 0 && (
        <div className="surface p-6 text-center">
          <p className="text-sm font-semibold">No events match</p>
          <p className="mt-1 text-xs text-fg-muted">
            Try another tab, clear the search, or widen the time window.
          </p>
        </div>
      )}

      {state === "ready" && events.map((event) => (
        <CtfCard key={event.id} event={event} now={now} />
      ))}
    </section>
  );
}
