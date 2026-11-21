import Link from "next/link";
import { ArrowUpRight, Ban, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { API_URL } from "@/lib/api";
import type { AdminSession } from "@/lib/admin-session";
import type { AdminUser } from "@/lib/admin-api";
import {
  canManageRole,
  hasPermission,
  roleLabels,
  type GlobalRole,
} from "@/lib/admin-permissions";
import { MemberSelect } from "./member-select";
import type { MemberAction } from "./member-action-dialog";

export function MemberRow({
  user,
  actor,
  permissions,
  assignable,
  onAction,
}: {
  user: AdminUser;
  actor: AdminSession;
  permissions: readonly string[];
  assignable: GlobalRole[];
  onAction: (action: MemberAction) => void;
}) {
  const name =
    [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") ||
    user.username;
  const self = user.id === actor.id;
  const manageable = !self && canManageRole(actor.role, user.role);
  const peerSuperadmin = !self && actor.role === "SUPERADMIN" && user.role === "SUPERADMIN";
  const canAssignRole =
    hasPermission(permissions, "users.role.assign") && (manageable || peerSuperadmin);
  const canBan = hasPermission(permissions, "users.ban") && manageable;
  const banned = Boolean(user.bannedAt);
  const BanIcon = banned ? ShieldCheck : Ban;
  const roleOptions = Object.fromEntries(
    assignable.map((role) => [role, roleLabels[role]]),
  ) as Record<GlobalRole, string>;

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
              @{user.username}
              {user.email ? ` · ${user.email}` : ""}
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
        {canAssignRole ? (
          <MemberSelect
            label={`Role for @${user.username}`}
            value={user.role}
            options={roleOptions}
            disabled={self}
            onChange={(role) => {
              if (role !== user.role) onAction({ kind: "role", user, role });
            }}
          />
        ) : (
          <Badge variant="outline">{roleLabels[user.role]}</Badge>
        )}
      </TableCell>
      <TableCell className="col-span-2 row-start-3 min-w-0 whitespace-normal">
        <Badge variant={banned ? "destructive" : "secondary"}>
          {banned ? "Banned" : "Active"}
        </Badge>
        {user.banReason && (
          <p className="mt-1 break-words text-xs text-muted-foreground md:max-w-48">
            {user.banReason}
          </p>
        )}
      </TableCell>
      <TableCell className="col-start-2 row-start-2 min-w-0">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            render={<Link href={`/admin/users/${encodeURIComponent(user.id)}`} />}
            nativeButton={false}
            aria-label={`Manage @${user.username}`}
          >
            <ArrowUpRight aria-hidden="true" />
          </Button>
          {canBan && (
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
