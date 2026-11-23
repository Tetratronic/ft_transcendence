import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";
import { requireAuthenticated } from "@/lib/auth";

export default async function CommunityLayout({ children }: { children: ReactNode }) {
  await requireAuthenticated();
  return <RealtimeProvider><AppShell>{children}</AppShell></RealtimeProvider>;
}
