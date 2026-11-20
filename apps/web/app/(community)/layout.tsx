import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";

export default function CommunityLayout({ children }: { children: ReactNode }) {
  return <RealtimeProvider><AppShell>{children}</AppShell></RealtimeProvider>;
}
