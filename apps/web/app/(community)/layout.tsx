import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";
import { requireAuthenticated } from "@/lib/auth";

export default async function CommunityLayout({ children }: { children: ReactNode }) {
  const user = await requireAuthenticated();
  return (
    <RealtimeProvider initialUser={user}>
      <AppShell>{children}</AppShell>
    </RealtimeProvider>
  );
}
