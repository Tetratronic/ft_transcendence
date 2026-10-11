/**
 * Base URL the *browser* uses to reach the API.
 * - Local dev: http://localhost:3001 (default)
 * - Docker:    https://localhost:8443/api (baked in at build time via NEXT_PUBLIC_API_URL)
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * Base URL used by *server-side* code (server components, route handlers).
 * Inside Docker the web container reaches the API directly on the internal
 * network (API_INTERNAL_URL=http://api:3001); otherwise falls back to API_URL.
 */
export const SERVER_API_URL = process.env.API_INTERNAL_URL ?? API_URL;
