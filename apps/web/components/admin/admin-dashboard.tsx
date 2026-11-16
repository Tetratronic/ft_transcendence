"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import type { CurrentUser } from "@/hooks/use-current-user";
import { ApiError } from "@/lib/posts-api";
import {
  getAdminStats,
  getManagedUsers,
  type AdminStats as Stats,
  type UsersPage,
} from "@/lib/moderation-api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminStats } from "./admin-stats";
import { MemberFilters, type MemberFilterValues } from "./member-filters";
import { MembersTable } from "./members-table";
import { MemberActionDialog, type MemberAction } from "./member-action-dialog";

const initialFilters = { search: "", role: "", status: "", page: 1 };

export function AdminDashboard({ actor }: { actor: CurrentUser }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [refreshCount, setRefreshCount] = useState(0);
  const [members, setMembers] = useState<UsersPage | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<MemberAction | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (query.trim() === filters.search) return;
    const timer = setTimeout(() => {
      setLoading(true);
      setFilters((current) => ({ ...current, search: query.trim(), page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, filters.search]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(filters.page) });
    for (const key of ["search", "role", "status"] as const) {
      if (filters[key]) params.set(key, filters[key]);
    }
    Promise.all([getManagedUsers(params, controller.signal), getAdminStats(controller.signal)])
      .then(([users, overview]) => {
        if (controller.signal.aborted) return;
        if (filters.page > users.totalPages) {
          setFilters((current) => ({ ...current, page: Math.max(1, users.totalPages) }));
          return;
        }
        setMembers(users);
        setStats(overview);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        // The API checks access on every request; no separate session polling is needed.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          router.replace("/dashboard");
          router.refresh();
        }
        setError(err instanceof Error ? err.message : "Could not load members.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [filters, refreshCount, router]);

  function reload() {
    setLoading(true);
    setRefreshCount((count) => count + 1);
  }

  function changeFilters(patch: Partial<MemberFilterValues>) {
    setLoading(true);
    setFilters((current) => ({ ...current, ...patch, page: 1 }));
  }

  return (
    <div className="dark app-theme min-h-dvh bg-background text-foreground">
      <a
        href="#members"
        className="sr-only focus:not-sr-only focus:absolute focus:bg-primary focus:p-3 focus:text-primary-foreground"
      >
        Skip to members
      </a>
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck aria-hidden="true" />
            <div>
              <p className="text-sm font-medium">Administration</p>
              <p className="text-xs text-muted-foreground">@{actor.username}</p>
            </div>
          </div>
          <Button variant="outline" render={<Link href="/dashboard" />} nativeButton={false}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back to community
          </Button>
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-3">
            <Badge variant="secondary">Superadmin workspace</Badge>
            <h1 className="text-3xl font-semibold tracking-tight">Community overview</h1>
            <p className="text-sm text-muted-foreground">
              Manage people, permissions and community access.
            </p>
          </div>
          <Button variant="outline" disabled={loading} onClick={reload}>
            <RefreshCw data-icon="inline-start" aria-hidden="true" />
            Refresh
          </Button>
        </div>
        <AdminStats stats={stats} />
        <Card id="members" aria-labelledby="members-title" className="scroll-mt-6">
          <CardHeader>
            <CardTitle>
              <h2 id="members-title">Members ({members?.total.toLocaleString() ?? "…"})</h2>
            </CardTitle>
            <CardDescription>Find an account to manage its role or access.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <MemberFilters
              filters={filters}
              query={query}
              onQueryChange={setQuery}
              onChange={changeFilters}
            />
            {notice && (
              <Alert role="status">
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            )}
            <MembersTable
              actor={actor}
              members={members}
              loading={loading}
              error={error}
              onAction={setAction}
              onRetry={reload}
              onReset={() => {
                setQuery("");
                changeFilters(initialFilters);
              }}
              onPageChange={(page) => {
                setLoading(true);
                setFilters((current) => ({ ...current, page }));
              }}
            />
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">
          Role changes apply immediately. Banned members lose account access until they are
          unbanned.
        </p>
      </main>
      {action && (
        <MemberActionDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={(message) => {
            setNotice(message);
            reload();
          }}
        />
      )}
    </div>
  );
}
