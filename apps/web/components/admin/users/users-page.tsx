"use client";

import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import {
  getAdminUsers,
  getRoleMatrix,
  type RoleMatrix,
  type UsersPage as UsersPageData,
} from "@/lib/admin-api";
import { hasPermission, type GlobalRole } from "@/lib/admin-permissions";
import type { AdminSession } from "@/lib/admin-session";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AdminPageHeader, AdminSectionHeader } from "../admin-headers";
import { CreateUserDialog } from "./create-user-dialog";
import { ManageUserDialog } from "./manage-user-dialog";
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
  const [matrix, setMatrix] = useState<RoleMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [manageId, setManageId] = useState<string | null>(null);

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
      getRoleMatrix(controller.signal),
    ])
      .then(([users, roleMatrix]) => {
        if (controller.signal.aborted) return;
        if (filters.page > users.totalPages) {
          setFilters((current) => ({
            ...current,
            page: Math.max(1, users.totalPages),
          }));
          return;
        }
        setMembers(users);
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
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        title="Users"
        description="Find a member, check their role and status, then open the account to change access."
        actions={
          <>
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
          </>
        }
      />

      <section aria-labelledby="members-title" className="flex flex-col gap-4">
        <AdminSectionHeader
          id="members-title"
          title="Members"
          count={members?.total.toLocaleString() ?? "…"}
          description={
            hasPermission(permissions, "users.read.sensitive")
              ? "Moderators see names and statuses; your role can also see contact details."
              : "Contact details are hidden for your role."
          }
        />
        <MemberFilters
          filters={filters}
          query={query}
          onQueryChange={setQuery}
          onChange={changeFilters}
          showEmail={hasPermission(permissions, "users.read.sensitive")}
        />
        <MembersTable
          actor={actor}
          members={members}
          loading={loading}
          error={error}
          onManage={setManageId}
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
      </section>

      <p className="text-xs text-muted-foreground">
        Role changes apply immediately. Banned members lose account access until
        they are unbanned.
      </p>

      {createOpen && (
        <CreateUserDialog
          open
          onOpenChange={setCreateOpen}
          assignable={assignable}
          onCreated={(message) => {
            toast.success(message);
            reload();
          }}
        />
      )}

      <ManageUserDialog
        userId={manageId}
        open={manageId !== null}
        onOpenChange={(open) => {
          if (!open) setManageId(null);
        }}
        actor={actor}
        matrix={matrix}
        onChanged={reload}
      />
    </div>
  );
}
