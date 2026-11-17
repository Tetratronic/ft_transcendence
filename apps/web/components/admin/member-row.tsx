import Link from "next/link";
import { ArrowUpRight, Ban, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { CurrentUser } from "@/hooks/use-current-user";
import type { ManagedUser } from "@/lib/moderation-api";
import { API_URL } from "@/lib/api";
import { canBanUser, roleLabels } from "@/lib/moderation-permissions";
import { MemberSelect } from "./member-select";
import type { MemberAction } from "./member-action-dialog";

export function MemberRow({
  user,
  actor,
  onAction,
}: {
  user: ManagedUser;
  actor: CurrentUser;
  onAction: (action: MemberAction) => void;
}) {
  const name =
    [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") || user.username;
  const self = user.id === actor.id;
  const banned = Boolean(user.bannedAt);
  const BanIcon = banned ? ShieldCheck : Ban;
  return (
    <TableRow className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-4 md:table-row">
      <TableCell className="col-span-2 min-w-0 whitespace-normal">
        <div className="flex items-start gap-3">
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
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {name}
              {self && <Badge variant="secondary">You</Badge>}
            </p>
            <p className="break-all text-xs text-muted-foreground">
              @{user.username} · {user.email || "No email"}
            </p>
            <p className="text-xs text-muted-foreground">
              Joined{" "}
              {new Date(user.createdAt).toLocaleDateString("en", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <MemberSelect
          label={`Role for @${user.username}`}
          value={user.role}
          options={roleLabels}
          disabled={self}
          onChange={(role) => {
            if (role !== user.role) onAction({ kind: "role", user, role });
          }}
        />
      </TableCell>
      <TableCell className="col-span-2 row-start-3 min-w-0 whitespace-normal">
        <Badge variant={banned ? "destructive" : "secondary"}>{banned ? "Banned" : "Active"}</Badge>
        {user.banReason && (
          <p className="mt-1 break-words text-xs text-muted-foreground md:max-w-48">
            {user.banReason}
          </p>
        )}
      </TableCell>
      <TableCell className="col-start-2 row-start-2 min-w-0">
        <div className="flex flex-wrap justify-end gap-2">
          {user.profile && (
            <Button
              variant="ghost"
              size="icon"
              render={<Link href={`/profile/${encodeURIComponent(user.profile.id)}`} />}
              nativeButton={false}
              aria-label={`View @${user.username}'s profile`}
            >
              <ArrowUpRight aria-hidden="true" />
            </Button>
          )}
          {canBanUser(actor, user) && (
            <Button
              size="sm"
              variant={banned ? "outline" : "destructive"}
              aria-label={`${banned ? "Unban" : "Ban"} @${user.username}`}
              onClick={() => onAction({ kind: "ban", user })}
            >
              <BanIcon data-icon="inline-start" aria-hidden="true" />
              {banned ? "Unban" : "Ban"}
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
