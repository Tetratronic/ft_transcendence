import type { CtfStats } from "./ctf.types";
import styles from "./ctf.module.css";

export function CtfHeader({ stats, ready }: { stats: CtfStats; ready: boolean }) {
  const counters = [
    { label: "Live", value: stats.live },
    { label: "Upcoming", value: stats.upcoming },
    { label: "On-site", value: stats.onsite },
  ];

  return (
    <header className="grid gap-7 border-b border-border pb-7 lg:grid-cols-[1fr_auto] lg:items-end">
      <div>
        <p className="mono-label mb-3">Event intelligence / Source: CTFtime</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Capture the Flag <span className="text-accent">events.</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">
          Live and upcoming competitions from the CTFtime calendar.
          Times are shown in your local timezone.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md bg-border">
        {counters.map(({ label, value }) => (
          <div key={label} className="min-w-20 bg-surface px-4 py-3 text-right">
            <p className={`${styles.microLabel} text-fg-muted`}>{label}</p>
            <p className="mt-1 text-2xl font-semibold">{ready ? value : "–"}</p>
          </div>
        ))}
      </div>
    </header>
  );
}
