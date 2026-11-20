"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ClipboardList, RefreshCw, Search } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import { getAuditLog, type AuditPage } from "@/lib/admin-api";
import type { AdminSession } from "@/lib/admin-session";
import { roleLabels } from "@/lib/admin-permissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MemberSelect } from "./member-select";

const actionLabels: Record<string, string> = {
  "users.create": "Created user",
  "users.update": "Updated user",
  "users.delete": "Deleted user",
  "users.ban": "Banned user",
  "users.unban": "Unbanned user",
  "users.role.update": "Changed role",
  "users.sessions.revoke": "Revoked sessions",
};

const actionOptions = { "": "All actions", ...actionLabels };

const emptyFilters = { action: "", actorId: "", targetUserId: "" };

export function AuditLogPage({ actor }: { actor: AdminSession }) {
  const router = useRouter();
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    for (const key of ["action", "actorId", "targetUserId"] as const) {
      if (filters[key].trim()) params.set(key, filters[key].trim());
    }

    getAuditLog(params, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (page > result.totalPages) {
          setPage(Math.max(1, result.totalPages));
          return;
        }
        setData(result);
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
          router.replace("/admin");
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load the audit log.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [filters, page, refreshCount, router]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setFilters({
      action: draft.action,
      actorId: draft.actorId.trim(),
      targetUserId: draft.targetUserId.trim(),
    });
  }

  function reset() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
    setLoading(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          <Badge variant="secondary">Accountability</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">Audit log</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Every administrative mutation is recorded with the actor, target, and
            reason. Signed in as {roleLabels[actor.role]}.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setRefreshCount((count) => count + 1);
          }}
        >
          {loading ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RefreshCw data-icon="inline-start" aria-hidden="true" />
          )}
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Narrow the log by action or account ID.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={apply} className="flex flex-col gap-3">
            <FieldGroup className="gap-3 md:flex-row">
              <Field className="min-w-0 flex-1">
                <FieldLabel htmlFor="audit-action" className="sr-only">
                  Action
                </FieldLabel>
                <MemberSelect
                  id="audit-action"
                  label="Filter by action"
                  value={draft.action}
                  options={actionOptions}
                  onChange={(action) => setDraft((current) => ({ ...current, action }))}
                />
              </Field>
              <Field className="min-w-0 flex-1">
                <FieldLabel htmlFor="audit-actor" className="sr-only">
                  Actor ID
                </FieldLabel>
                <Input
                  id="audit-actor"
                  placeholder="Actor user ID"
                  maxLength={100}
                  value={draft.actorId}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, actorId: event.target.value }))
                  }
                />
              </Field>
              <Field className="min-w-0 flex-1">
                <FieldLabel htmlFor="audit-target" className="sr-only">
                  Target user ID
                </FieldLabel>
                <Input
                  id="audit-target"
                  placeholder="Target user ID"
                  maxLength={100}
                  value={draft.targetUserId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      targetUserId: event.target.value,
                    }))
                  }
                />
              </Field>
            </FieldGroup>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" onClick={reset}>
                Clear
              </Button>
              <Button type="submit">
                <Search data-icon="inline-start" aria-hidden="true" />
                Apply filters
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card aria-labelledby="audit-title">
        <CardHeader>
          <CardTitle>
            <h2 id="audit-title">Recorded actions ({data?.total.toLocaleString() ?? "…"})</h2>
          </CardTitle>
          <CardDescription>Newest actions appear first.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">Loading audit log…</span>
              {[0, 1, 2, 3, 4].map((key) => (
                <Skeleton key={key} className="h-12 w-full" />
              ))}
            </div>
          ) : !data?.data.length ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClipboardList aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No audit entries</EmptyTitle>
                <EmptyDescription>
                  No actions match these filters yet.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <Table>
                <TableCaption className="sr-only">
                  Administrative actions, newest first
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">When</TableHead>
                    <TableHead scope="col">Actor</TableHead>
                    <TableHead scope="col">Action</TableHead>
                    <TableHead scope="col">Target</TableHead>
                    <TableHead scope="col">Reason</TableHead>
                    <TableHead scope="col">IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleString("en", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">@{entry.actorUsername}</span>
                          <span className="text-xs text-muted-foreground">
                            {roleLabels[entry.actorRole]}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {actionLabels[entry.action] ?? entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {entry.targetUsername ? (
                          <span>@{entry.targetUsername}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-56 whitespace-normal text-sm text-muted-foreground">
                        {entry.reason || "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {entry.ipAddress || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <nav
                aria-label="Audit pages"
                className="mt-4 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-xs text-muted-foreground">
                  Page {data.page} of {data.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={data.page <= 1}
                    onClick={() => {
                      setLoading(true);
                      setPage(data.page - 1);
                    }}
                  >
                    <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    disabled={data.page >= data.totalPages}
                    onClick={() => {
                      setLoading(true);
                      setPage(data.page + 1);
                    }}
                  >
                    Next
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                </div>
              </nav>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
