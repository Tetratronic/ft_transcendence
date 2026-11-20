import { ArrowLeft, ArrowRight, Users } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminSession } from "@/lib/admin-session";
import type { UsersPage } from "@/lib/admin-api";
import type { GlobalRole } from "@/lib/admin-permissions";
import { MemberRow } from "./member-row";
import type { MemberAction } from "./member-action-dialog";

export function MembersTable({
  actor,
  permissions,
  assignable,
  members,
  loading,
  error,
  onAction,
  onRetry,
  onReset,
  onPageChange,
}: {
  actor: AdminSession;
  permissions: readonly string[];
  assignable: GlobalRole[];
  members: UsersPage | null;
  loading: boolean;
  error: string | null;
  onAction: (action: MemberAction) => void;
  onRetry: () => void;
  onReset: () => void;
  onPageChange: (page: number) => void;
}) {
  if (loading)
    return (
      <div role="status" className="flex flex-col gap-4 py-4">
        <span className="sr-only">Loading members…</span>
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-16 w-full" />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  if (!members?.data.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No members found</EmptyTitle>
          <EmptyDescription>Try a different name or clear your filters.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onReset}>
            Clear filters
          </Button>
        </EmptyContent>
      </Empty>
    );
  return (
    <>
      <Table className="block md:table">
        <TableCaption className="sr-only">
          Community members and administrative controls
        </TableCaption>
        <TableHeader className="hidden md:table-header-group">
          <TableRow>
            <TableHead scope="col">Member / contact</TableHead>
            <TableHead scope="col">Role</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col" className="text-right">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="block md:table-row-group">
          {members.data.map((user) => (
            <MemberRow
              key={user.id}
              user={user}
              actor={actor}
              permissions={permissions}
              assignable={assignable}
              onAction={onAction}
            />
          ))}
        </TableBody>
      </Table>
      <nav
        aria-label="Member pages"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-xs text-muted-foreground">
          Page {members.page} of {members.totalPages}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={members.page <= 1}
            onClick={() => onPageChange(members.page - 1)}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={members.page >= members.totalPages}
            onClick={() => onPageChange(members.page + 1)}
          >
            Next
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </nav>
    </>
  );
}
