"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, Users } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import { getAdminStats, getAdminUsers, getRoleMatrix, type AdminStats, type RoleMatrix, type UsersPage as UsersPageData } from "@/lib/admin-api";
import { hasPermission, type GlobalRole } from "@/lib/admin-permissions";
import type { AdminSession } from "@/lib/admin-session";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { CreateUserDialog } from "./create-user-dialog";
import { MemberActionDialog, type MemberAction } from "./member-action-dialog";
import { MemberFilters, type MemberFilterValues } from "./member-filters";
import { MembersTable } from "./members-table";

const initialFilters = { search: "", role: "", status: "", page: 1 };

export function UsersPage({ actor }: { actor: AdminSession }) {
  const router = useRouter();
  const permissions = actor.permissions;
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [refreshCount, setRefreshCount] = useState(0);
  const [members, setMembers] = useState<UsersPageData | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [matrix, setMatrix] = useState<RoleMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<MemberAction | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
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

    Promise.all([
      getAdminUsers(params, controller.signal),
      getAdminStats(controller.signal),
      getRoleMatrix(controller.signal),
    ])
      .then(([users, overview, roleMatrix]) => {
        if (controller.signal.aborted) return;
        if (filters.page > users.totalPages) {
          setFilters((current) => ({
            ...current,
            page: Math.max(1, users.totalPages),
          }));
          return;
        }
        setMembers(users);
        setStats(overview);
        setMatrix(roleMatrix);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          router.replace("/dashboard");
          return;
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

  const assignable: GlobalRole[] = matrix?.assignable ?? [];
  const canCreate = hasPermission(permissions, "users.create");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          <Badge variant="secondary">Directory</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Find an account to review its role, access, and account state.
          </p>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border px-2 py-1">
              {stats ? stats.users.toLocaleString() : "…"} members
            </span>
            <span className="rounded-full border px-2 py-1">
              {stats ? stats.staff.toLocaleString() : "…"} staff
            </span>
            <span className="rounded-full border px-2 py-1">
              {stats ? stats.banned.toLocaleString() : "…"} banned
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={loading} onClick={reload}>
            {loading ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
            )}
            Refresh
          </Button>
          {canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              Create user
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Card aria-labelledby="members-title">
        <CardHeader>
          <CardTitle>
            <h2 id="members-title" className="flex items-center gap-2">
              <Users aria-hidden="true" />
              Members ({members?.total.toLocaleString() ?? "…"})
            </h2>
          </CardTitle>
          <CardDescription>
            {hasPermission(permissions, "users.read.sensitive")
              ? "Moderators see names and statuses; your role can also see contact details."
              : "Contact details are hidden for your role."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <MemberFilters
            filters={filters}
            query={query}
            onQueryChange={setQuery}
            onChange={changeFilters}
            showEmail={hasPermission(permissions, "users.read.sensitive")}
          />
          <MembersTable
            actor={actor}
            permissions={permissions}
            assignable={assignable}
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
        Role changes apply immediately. Banned members lose account access until
        they are unbanned.
      </p>

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        assignable={assignable}
        onCreated={(message) => {
          setNotice(message);
          reload();
        }}
      />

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
