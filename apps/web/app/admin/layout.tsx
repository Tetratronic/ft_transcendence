import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireAdminSession } from "@/lib/admin-server";
import { roleLabels } from "@/lib/admin-permissions";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminNav } from "@/components/admin/admin-nav";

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
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to admin content
      </a>
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
            >
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Administration</p>
              <p className="text-xs text-muted-foreground">
                @{session.username} · {roleLabels[session.role]}
              </p>
            </div>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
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
