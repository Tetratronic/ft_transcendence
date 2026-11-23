import { ChevronLeft, ChevronRight } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { API_URL } from "@/lib/api";
import type { AdminSession } from "@/lib/admin-session";
import { roleLabels } from "@/lib/admin-permissions";
import type { AdminUser, UsersPage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

export function MembersTable({
  actor,
  members,
  loading,
  error,
  onManage,
  onRetry,
  onReset,
  onPageChange,
}: {
  actor: AdminSession;
  members: UsersPage | null;
  loading: boolean;
  error: string | null;
  onManage: (userId: string) => void;
  onRetry: () => void;
  onReset: () => void;
  onPageChange: (page: number) => void;
}) {
  if (loading)
    return (
      <div role="status" className="flex flex-col gap-4 py-2">
        <span className="sr-only">Loading members…</span>
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="flex items-center gap-3" aria-hidden="true">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/5" />
            </div>
            <Skeleton className="h-7 w-20" />
          </div>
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
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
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
      <div className="border-y border-border">
        <Table className="min-w-[44rem]">
          <TableCaption className="sr-only">
            Community members and administrative controls
          </TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col">Member</TableHead>
              <TableHead scope="col">Role</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Joined</TableHead>
              <TableHead scope="col" className="text-right">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.data.map((user) => (
              <MemberRow
                key={user.id}
                user={user}
                actor={actor}
                onManage={onManage}
              />
            ))}
          </TableBody>
        </Table>
      </div>
      <nav
        aria-label="Member pages"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          Page {members.page} / {members.totalPages}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={members.page <= 1}
            onClick={() => onPageChange(members.page - 1)}
          >
            <ChevronLeft data-icon="inline-start" aria-hidden="true" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={members.page >= members.totalPages}
            onClick={() => onPageChange(members.page + 1)}
          >
            Next
            <ChevronRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </nav>
    </>
  );
}

function MemberRow({
  user,
  actor,
  onManage,
}: {
  user: AdminUser;
  actor: AdminSession;
  onManage: (userId: string) => void;
}) {
  const name =
    [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") ||
    user.username;
  const self = user.id === actor.id;
  const banned = Boolean(user.bannedAt);

  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="py-3 whitespace-normal">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage
              src={
                user.profile?.imageUrl
                  ? `${API_URL}/avatar/${encodeURIComponent(user.profile.imageUrl)}`
                  : undefined
              }
              alt=""
            />
            <AvatarFallback>{user.username.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              {name}
              {self && (
                <span className="text-xs text-muted-foreground">(you)</span>
              )}
            </p>
            <p className="break-all text-xs text-muted-foreground">
              @{user.username}
              {user.email ? ` · ${user.email}` : ""}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="py-3 text-sm whitespace-nowrap">
        {roleLabels[user.role]}
      </TableCell>
      <TableCell className="py-3 whitespace-normal">
        <span className="inline-flex items-center gap-2 text-sm">
          <span
            className={cn(
              "size-1.5 shrink-0",
              banned ? "bg-destructive" : "bg-foreground/40",
            )}
            aria-hidden="true"
          />
          <span className={banned ? "text-destructive" : undefined}>
            {banned ? "Banned" : "Active"}
          </span>
        </span>
        {user.banReason && (
          <p className="mt-1 max-w-56 break-words text-xs text-muted-foreground">
            {user.banReason}
          </p>
        )}
      </TableCell>
      <TableCell className="py-3 whitespace-nowrap">
        <time
          dateTime={user.createdAt}
          className="font-mono text-xs text-muted-foreground tabular-nums"
        >
          {new Date(user.createdAt).toLocaleDateString("en", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </time>
      </TableCell>
      <TableCell className="py-3 text-right">
        <Button
          size="sm"
          aria-label={`Manage @${user.username}`}
          onClick={() => onManage(user.id)}
        >
          Manage
        </Button>
      </TableCell>
    </TableRow>
  );
}
