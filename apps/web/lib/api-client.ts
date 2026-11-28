import { API_URL } from "./api";

const AUTH_ACTION_PATH_REGEX = /^\/auth\/(login|register|logout|refresh|session|2fa\/verify)\/?$/;

// Browser requests in the same tab share refresh-token rotation.
let refreshAttempt: Promise<boolean> | null = null;
let sessionCheck: Promise<boolean> | null = null;
let refreshVersion = 0;
let refreshing = false;
let loggingOut = false;

function apiUrl(path: string): string {
  return new URL(
    `${API_URL}${path}`,
    typeof window === "undefined" ? undefined : window.location.origin,
  ).href;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isApiStatus(error: unknown, ...statuses: number[]): error is ApiError {
  return error instanceof ApiError && statuses.includes(error.status);
}

/** Extract a readable message from an API JSON error response. */
export function extractApiMessage(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null && "message" in body) {
    const { message } = body;
    if (Array.isArray(message) && message.length > 0) return String(message[0]);
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

function refreshSession(requestVersion: number): Promise<boolean> {
  // A late 401 may belong to a request sent before the last refresh finished.
  if (refreshAttempt && (refreshing || requestVersion !== refreshVersion)) {
    return refreshAttempt;
  }

  refreshing = true;
  refreshAttempt = (async () => {
    const response = await fetch(apiUrl("/auth/refresh"), {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      // One cancelled request must not cancel another request's refresh.
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 401 || response.status === 403) return false;
    if (!response.ok) throw new Error("Could not refresh your session. Try again.");
    return true;
  })().finally(() => {
    refreshing = false;
    refreshVersion += 1;
  });
  return refreshAttempt;
}

/** Make a browser API request and retry once after an expired session. */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const version = refreshVersion;
  const isAuthAction = AUTH_ACTION_PATH_REGEX.test(path.split("?")[0]);
  const request = new Request(apiUrl(path), {
    ...options,
    credentials: "include",
    cache: "no-store",
  });
  // Clone before fetch consumes the body, only when a 401 retry is possible.
  const retry = !isAuthAction && !loggingOut ? request.clone() : null;
  const response = await fetch(request);
  if (response.status !== 401 || !retry || loggingOut) return response;

  request.signal.throwIfAborted();
  if (!(await refreshSession(version)) || loggingOut) return response;
  request.signal.throwIfAborted();
  return fetch(retry);
}

/** Check or silently refresh the current session without triggering 401 errors. */
export function checkSession(): Promise<boolean> {
  if (sessionCheck) return sessionCheck;

  sessionCheck = (async () => {
    try {
      const response = await fetch(apiUrl("/auth/session"), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) return false;
      const body: unknown = await response.json().catch(() => null);
      return (
        typeof body === "object" &&
        body !== null &&
        "authenticated" in body &&
        body.authenticated === true
      );
    } catch {
      return false;
    }
  })().finally(() => {
    sessionCheck = null;
  });

  return sessionCheck;
}

/** Clear cookies after any pending rotation so refresh cannot undo logout. */
export async function logoutSession(): Promise<void> {
  loggingOut = true;
  try {
    if (refreshing && refreshAttempt) await refreshAttempt.catch(() => undefined);
    const response = await fetch(apiUrl("/auth/logout"), {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error("Could not sign out. Try again.");
  } finally {
    refreshVersion += 1;
    refreshAttempt = Promise.resolve(false);
    loggingOut = false;
  }
}
