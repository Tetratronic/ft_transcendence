/** Mirrors the API contract in apps/api/src/ctf/ctf.types.ts. */
export type CtfStatus = "live" | "upcoming";

export interface CtfEvent {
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
}

export interface CtfListResponse {
  source: "CTFtime";
  fetchedAt: string;
  stale: boolean;
  events: CtfEvent[];
}

export const CTF_WINDOWS = [7, 30, 90] as const;
export type CtfWindow = (typeof CTF_WINDOWS)[number];
export type CtfTab = CtfStatus | "all";
export type CtfVenue = "any" | "online" | "onsite";
export type LoadState = "loading" | "ready" | "error";

export interface CtfFilterValues {
  tab: CtfTab;
  query: string;
  format: string;
  venue: CtfVenue;
}

export interface CtfStats {
  live: number;
  upcoming: number;
  onsite: number;
}
