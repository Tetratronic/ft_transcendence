"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Ban,
  KeyRound,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import type { AdminSession } from "@/lib/admin-session";
import {
  deleteAdminUser,
  revokeAdminUserSessions,
  type AdminUserDetail as UserDetail,
  type RoleMatrix,
} from "@/lib/admin-api";
import {
  canManageRole,
  hasPermission,
  roleLabels,
  type GlobalRole,
} from "@/lib/admin-permissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ConfirmAction } from "@/components/moderation/confirm-action";
import { API_URL } from "@/lib/api";
import { EditUserDialog } from "./edit-user-dialog";
import { MemberActionDialog, type MemberAction } from "./member-action-dialog";
import { MemberSelect } from "./member-select";

type PendingConfirm = "revoke" | "delete" | null;

export function AdminUserDetail({
  actor,
  user,
  matrix,
}: {
  actor: AdminSession;
  user: UserDetail;
  matrix: RoleMatrix;
}) {
  const router = useRouter();
  const permissions = actor.permissions;
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [action, setAction] = useState<MemberAction | null>(null);
  const [confirming, setConfirming] = useState<PendingConfirm>(null);

  const self = user.id === actor.id;
  const manageable = !self && canManageRole(actor.role, user.role);
  const peerSuperadmin =
    !self && actor.role === "SUPERADMIN" && user.role === "SUPERADMIN";
  const canEdit = hasPermission(permissions, "users.update") && manageable;
  const canAssignRole =
    hasPermission(permissions, "users.role.assign") &&
    (manageable || peerSuperadmin);
  const canBan = hasPermission(permissions, "users.ban") && manageable;
  const canRevoke =
    hasPermission(permissions, "users.sessions.revoke") && manageable;
  const canDelete = hasPermission(permissions, "users.delete") && manageable;

  const banned = Boolean(user.bannedAt);
  const name =
    [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") ||
    user.username;
  const roleOptions = Object.fromEntries(
    matrix.assignable.map((role) => [role, roleLabels[role]]),
  ) as Record<GlobalRole, string>;

  function handleError(err: unknown) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      router.replace("/dashboard");
      router.refresh();
    }
    setError(
      err instanceof Error ? err.message : "Could not complete this action.",
    );
  }

  function refreshWith(message: string) {
    setNotice(message);
    setError(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Avatar size="lg">
            <AvatarImage
              src={
                user.profile?.imageUrl
                  ? `${API_URL}/avatar/${encodeURIComponent(user.profile.imageUrl)}`
                  : undefined
              }
              alt=""
            />
            <AvatarFallback>
              {user.username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
              <Badge variant="secondary">{roleLabels[user.role]}</Badge>
              {self && <Badge variant="outline">You</Badge>}
              <Badge variant={banned ? "destructive" : "outline"}>
                {banned ? "Banned" : "Active"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
            <p className="text-xs text-muted-foreground">
              Joined{" "}
              {new Date(user.createdAt).toLocaleDateString("en", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
        <Button variant="outline" render={<Link href="/admin/users" />} nativeButton={false}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          All users
        </Button>
      </div>

      {notice && (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Identity</CardTitle>
              <CardDescription>Account and contact information.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Detail label="Username" value={`@${user.username}`} />
              <Detail label="Email" value={user.email ?? "Hidden for your role"} />
              <Detail
                label="Email verified"
                value={
                  user.emailVerified === undefined
                    ? "Hidden for your role"
                    : user.emailVerified
                      ? "Yes"
                      : "No"
                }
              />
              <Detail
                label="Two-factor"
                value={
                  user.twoFactorEnabled === undefined
                    ? "Hidden for your role"
                    : user.twoFactorEnabled
                      ? "Enabled"
                      : "Disabled"
                }
              />
              {user.banReason && <Detail label="Ban reason" value={user.banReason} />}
              {user.profile?.headline && (
                <Detail label="Headline" value={user.profile.headline} />
              )}
              {user.profile?.country && (
                <Detail label="Country" value={user.profile.country} />
              )}
              {user.profile?.bio && (
                <Detail label="Bio" value={user.profile.bio} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
              <CardDescription>Community contributions.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-4">
              <Detail label="Posts" value={user._count.posts.toLocaleString()} />
              <Detail
                label="Comments"
                value={user._count.comments.toLocaleString()}
              />
              <Detail label="Likes" value={user._count.likes.toLocaleString()} />
            </CardContent>
          </Card>

          {user.refreshTokens && (
            <Card>
              <CardHeader>
                <CardTitle>Active sessions</CardTitle>
                <CardDescription>
                  Refresh tokens that can still renew this account’s session.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                {user.refreshTokens.length === 0 ? (
                  <p className="text-muted-foreground">No active sessions.</p>
                ) : (
                  user.refreshTokens.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    >
                      <span className="font-mono text-xs">{session.id.slice(0, 12)}…</span>
                      <span className="text-xs text-muted-foreground">
                        expires{" "}
                        {new Date(session.expiresAt).toLocaleDateString("en", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {user.oauthAccounts && user.oauthAccounts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Connected accounts</CardTitle>
                <CardDescription>External sign-in providers.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {user.oauthAccounts.map((account) => (
                  <Badge key={`${account.provider}-${account.createdAt}`} variant="outline">
                    {account.provider}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
              <CardDescription>
                Actions available to your role for this member.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {canEdit && (
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <Pencil data-icon="inline-start" aria-hidden="true" />
                  Edit account
                </Button>
              )}

              {canAssignRole && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Role</p>
                  <MemberSelect
                    label={`Role for @${user.username}`}
                    value={user.role}
                    options={roleOptions}
                    onChange={(role) => {
                      if (role !== user.role) setAction({ kind: "role", user, role });
                    }}
                  />
                </div>
              )}

              {canBan && (
                <Button
                  variant={banned ? "outline" : "destructive"}
                  onClick={() => setAction({ kind: "ban", user })}
                >
                  <Ban data-icon="inline-start" aria-hidden="true" />
                  {banned ? "Unban member" : "Ban member"}
                </Button>
              )}

              {canRevoke && (
                <Button variant="outline" onClick={() => setConfirming("revoke")}>
                  <KeyRound data-icon="inline-start" aria-hidden="true" />
                  Revoke sessions
                </Button>
              )}

              {canDelete && (
                <>
                  <Separator />
                  <Button
                    variant="destructive"
                    onClick={() => setConfirming("delete")}
                  >
                    <Trash2 data-icon="inline-start" aria-hidden="true" />
                    Delete account
                  </Button>
                </>
              )}

              {!canEdit && !canAssignRole && !canBan && !canRevoke && !canDelete && (
                <p className="text-sm text-muted-foreground">
                  You can view this account but cannot change it with your role.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your permissions</CardTitle>
              <CardDescription>Server-enforced capabilities.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {permissions.map((permission) => (
                <Badge key={permission} variant="outline">
                  {permission}
                </Badge>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <EditUserDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        user={user}
        onSaved={refreshWith}
      />

      {action && (
        <MemberActionDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={refreshWith}
        />
      )}

      {confirming === "revoke" && (
        <ConfirmAction
          title={`Revoke sessions for @${user.username}?`}
          description="All refresh tokens will be revoked. The member will have to sign in again."
          label="Revoke sessions"
          destructive
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            try {
              await revokeAdminUserSessions(user.id);
            } catch (err) {
              handleError(err);
              throw err;
            }
            refreshWith(`Revoked sessions for @${user.username}.`);
          }}
        />
      )}

      {confirming === "delete" && (
        <ConfirmAction
          title={`Delete @${user.username}?`}
          description="This permanently removes the account. Posts and comments may be removed with it. Team owners must transfer or delete their teams first; the API will reject the deletion otherwise."
          label="Delete account"
          reason
          destructive
          onClose={() => setConfirming(null)}
          onConfirm={async (reason) => {
            try {
              await deleteAdminUser(user.id, reason);
            } catch (err) {
              handleError(err);
              throw err;
            }
            router.push("/admin/users");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className="break-words text-sm">{value}</p>
    </div>
  );
}
