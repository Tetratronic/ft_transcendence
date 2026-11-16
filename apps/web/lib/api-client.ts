import { API_URL } from "./api";

// Browser requests in the same tab share refresh-token rotation.
let refreshAttempt: Promise<boolean> | null = null;
let refreshVersion = 0;
let refreshing = false;
let loggingOut = false;

function apiUrl(path: string): string {
  return new URL(
    `${API_URL}${path}`,
    typeof window === "undefined" ? undefined : window.location.origin,
  ).href;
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
    if (!response.ok) throw new Error("Unable to refresh your session. Please try again.");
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
  const request = new Request(apiUrl(path), {
    ...options,
    credentials: "include",
    cache: "no-store",
  });
  // Clone before fetch consumes the body, including JSON and file uploads.
  const retry = request.clone();
  const response = await fetch(request);
  const isAuthAction = /^\/auth\/(login|register|logout|refresh)\/?$/.test(path.split("?")[0]);
  if (response.status !== 401 || isAuthAction || loggingOut) return response;

  request.signal.throwIfAborted();
  if (!(await refreshSession(version)) || loggingOut) return response;
  request.signal.throwIfAborted();
  return fetch(retry);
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
    if (!response.ok) throw new Error("Unable to sign out. Please try again.");
  } finally {
    refreshVersion += 1;
    refreshAttempt = Promise.resolve(false);
    loggingOut = false;
  }
}
