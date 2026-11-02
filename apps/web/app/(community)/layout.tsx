import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAuthenticated } from "@/lib/auth";

export default async function CommunityLayout({ children }: { children: ReactNode }) {
  await requireAuthenticated();
  return <AppShell>{children}</AppShell>;
}
