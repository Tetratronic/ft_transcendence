"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useCurrentUser, type CurrentUser } from "@/hooks/use-current-user";
import { apiFetch } from "@/lib/api-client";
import { createRealtimeSocket, type RealtimeSocket } from "@/lib/realtime-socket";

const RealtimeContext = createContext<{ socket: RealtimeSocket | null; user: CurrentUser | null }>({
  socket: null, user: null,
});

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useCurrentUser();
  const userId = user?.id;
  const socket = useMemo(() => userId ? createRealtimeSocket() : null, [userId]);

  useEffect(() => {
    if (!socket) return;
    const controller = new AbortController();
    let retried = false;
    const onConnect = () => { retried = false; };
    const onError = async (error: Error) => {
      if (error.message !== "Unauthorized" || retried) return;
      retried = true;
      // A transport reconnect can be the first request after the access cookie expires.
      try {
        const res = await apiFetch("/auth/me", { signal: controller.signal });
        if (res.ok && (await res.json()).id === userId && !controller.signal.aborted) socket.connect();
      } catch {
        // The next navigation or reconnect can recover the session.
      }
    };
    socket.on("connect", onConnect);
    socket.on("connect_error", onError);
    socket.connect();
    return () => {
      controller.abort();
      socket.off("connect", onConnect);
      socket.off("connect_error", onError);
      socket.disconnect();
    };
  }, [socket, userId]);

  return <RealtimeContext.Provider value={{ socket, user }}>{children}</RealtimeContext.Provider>;
}

export const useRealtime = () => useContext(RealtimeContext);
