export const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export const dayFormat = new Intl.DateTimeFormat(undefined, { day: "2-digit" });
export const monthFormat = new Intl.DateTimeFormat(undefined, { month: "short" });
export const syncTimeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDuration(hours: number) {
  if (hours <= 0) return "—";
  if (hours < 48) return `${hours}h`;

  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days}d ${rest}h` : `${days}d`;
}

export function formatCountdown(target: string, now: number) {
  const diff = Date.parse(target) - now;
  if (diff <= 0) return "now";

  const minutes = Math.floor(diff / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(minutes, 1)}m`;
}

export function initials(title: string) {
  return (
    title
      .replace(/[^\p{L}\p{N} ]/gu, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "CTF"
  );
}
