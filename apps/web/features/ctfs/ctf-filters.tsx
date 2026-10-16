import {
  CTF_WINDOWS,
  type CtfFilterValues,
  type CtfStats,
  type CtfTab,
  type CtfVenue,
  type CtfWindow,
} from "./ctf.types";

const TABS: { id: CtfTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live now" },
  { id: "all", label: "All" },
];

interface CtfFiltersProps {
  values: CtfFilterValues;
  onChange: (values: CtfFilterValues) => void;
  days: CtfWindow;
  onDaysChange: (days: CtfWindow) => void;
  formats: string[];
  stats: CtfStats;
  loading: boolean;
  ready: boolean;
  onRefresh: () => void;
}

export function CtfFilters({
  values,
  onChange,
  days,
  onDaysChange,
  formats,
  stats,
  loading,
  ready,
  onRefresh,
}: CtfFiltersProps) {
  return (
    <section aria-label="Filters" className="surface mt-6 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="group" aria-label="Event status">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={values.tab === tab.id}
              onClick={() => onChange({ ...values, tab: tab.id })}
              className={values.tab === tab.id ? "button-primary" : "button-quiet"}
            >
              {tab.label}
              {ready && tab.id !== "all" && (
                <span className="font-mono text-[10px] opacity-75">
                  {stats[tab.id]}
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="button-secondary ml-auto"
          onClick={onRefresh}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,170px))]">
        <div className="field">
          <label htmlFor="ctf-search">Search</label>
          <input
            id="ctf-search"
            type="search"
            value={values.query}
            onChange={(event) => onChange({ ...values, query: event.target.value })}
            placeholder="Event, organizer or city…"
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="ctf-format">Format</label>
          <select
            id="ctf-format"
            value={values.format}
            onChange={(event) => onChange({ ...values, format: event.target.value })}
          >
            <option value="any">Any format</option>
            {formats.map((format) => (
              <option key={format} value={format}>{format}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ctf-venue">Venue</label>
          <select
            id="ctf-venue"
            value={values.venue}
            onChange={(event) => onChange({ ...values, venue: event.target.value as CtfVenue })}
          >
            <option value="any">Online &amp; on-site</option>
            <option value="online">Online only</option>
            <option value="onsite">On-site only</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="ctf-window">Window</label>
          <select
            id="ctf-window"
            value={days}
            onChange={(event) => onDaysChange(Number(event.target.value) as CtfWindow)}
          >
            {CTF_WINDOWS.map((window) => (
              <option key={window} value={window}>Next {window} days</option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
