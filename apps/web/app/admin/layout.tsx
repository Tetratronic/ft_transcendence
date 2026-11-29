import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminSession } from "@/lib/admin-server";
import { roleLabels } from "@/lib/admin-permissions";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminNav } from "@/components/admin/admin-nav";
import { SessionKeepAlive } from "@/components/session-keep-alive";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const token = (await cookies()).get("access_token")?.value;
  if (!token) redirect("/login");

  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");

  return (
    <div className="dark app-theme min-h-dvh bg-background text-foreground">
      <SessionKeepAlive />
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to admin content
      </a>
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <p className="truncate text-sm font-semibold">
              @{session.username}
            </p>
            <span className="shrink-0 text-xs text-muted-foreground">
              {roleLabels[session.role]}
            </span>
          </div>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back to community
          </Link>
        </div>
        <AdminNav permissions={session.permissions} />
      </header>
      <main
        id="admin-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl px-5 py-10 outline-none sm:px-8"
      >
        {children}
      </main>
    </div>
  );
}
