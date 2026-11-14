"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { AuthorProfile } from "@/lib/posts-api";
// TODO(auth): replace this temporary bridge when the auth owner exposes a context/hook.
import type { GlobalRole } from "@/lib/moderation-permissions";
export type { GlobalRole } from "@/lib/moderation-permissions";

export type CurrentUser = {
  id: string;
  username: string;
  role: GlobalRole;
  profile?: AuthorProfile | null;
};

export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/auth/me", { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) return null;
        if (!response.ok) throw new Error("Could not load your session.");
        return response.json() as Promise<CurrentUser>;
      })
      .then((data) => {
        if (!controller.signal.aborted) setUser(data);
      })
      .catch(() => {
        // Leave the user null; write actions stay disabled.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return { user, loading };
}
