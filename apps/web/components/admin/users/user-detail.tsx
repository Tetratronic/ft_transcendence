"use client";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, Pencil, Trash2 } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import type { AdminSession } from "@/lib/admin-session";
import {
  deleteAdminUser,
  type AdminUser,
  type RoleMatrix,
} from "@/lib/admin-api";
import {
  canManageRole,
  hasPermission,
  roleLabels,
  type GlobalRole,
} from "@/lib/admin-permissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/moderation/confirm-action";
import { EditUserDialog } from "./edit-user-dialog";
import { MemberActionDialog, type MemberAction } from "./member-action-dialog";
import { MemberSelect } from "./member-select";

type PendingConfirm = "delete" | null;

export function AdminUserDetail({
  actor,
  user,
  matrix,
  onRefresh,
  onDeleted,
}: {
  actor: AdminSession;
  user: AdminUser;
  matrix: RoleMatrix;
  onRefresh: () => void;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const permissions = actor.permissions;
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [action, setAction] = useState<MemberAction | null>(null);
  const [confirming, setConfirming] = useState<PendingConfirm>(null);

  const self = user.id === actor.id;
  const manageable = !self && canManageRole(actor.role, user.role);
  const canEdit = hasPermission(permissions, "users.update") && manageable;
  const canAssignRole =
    hasPermission(permissions, "users.role.assign") && manageable;
  const canBan = hasPermission(permissions, "users.ban") && manageable;
  const canDelete = hasPermission(permissions, "users.delete") && manageable;

  const banned = Boolean(user.bannedAt);
  const roleOptions = Object.fromEntries(
    matrix.assignable.map((role) => [role, roleLabels[role]]),
  ) as Record<GlobalRole, string>;
  const hasAccountActions = canEdit || canAssignRole;
  const hasDestructiveActions = canBan || canDelete;

  function handleError(err: unknown) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      router.replace("/dashboard");
      router.refresh();
    }
    const message = err instanceof Error ? err.message : "Could not complete this action.";
    toast.error(message);
    setError(message);
  }

  function refreshWith(message: string) {
    toast.success(message);
    setError(null);
    onRefresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {hasAccountActions && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">Account</h3>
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
        </section>
      )}

      {hasDestructiveActions && (
        <section className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 className="text-sm font-medium">Actions</h3>
          {canBan && (
            <Button
              variant={banned ? "outline" : "destructive"}
              onClick={() => setAction({ kind: "ban", user })}
            >
              <Ban data-icon="inline-start" aria-hidden="true" />
              {banned ? "Unban member" : "Ban member"}
            </Button>
          )}

          {canDelete && (
            <Button
              variant="destructive"
              onClick={() => setConfirming("delete")}
            >
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              Delete account
            </Button>
          )}
        </section>
      )}

      {!canEdit && !canAssignRole && !canBan && !canDelete && (
        <p className="text-sm text-muted-foreground">
          You can view this account but cannot change it with your role.
        </p>
      )}

      {editOpen && (
        <EditUserDialog
          open
          onOpenChange={setEditOpen}
          user={user}
          onSaved={refreshWith}
        />
      )}

      {action && (
        <MemberActionDialog
          action={action}
          onClose={() => setAction(null)}
          onSuccess={refreshWith}
        />
      )}

      {confirming === "delete" && (
        <ConfirmAction
          title={`Delete @${user.username}?`}
          description="This permanently removes the account. Posts and comments may be removed with it. Team owners must transfer or delete their teams first; the API will reject the deletion otherwise."
          label="Delete account"
          destructive
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            try {
              await deleteAdminUser(user.id);
            } catch (err) {
              handleError(err);
              throw err;
            }
            toast.success(`Deleted @${user.username}.`);
            onDeleted();
          }}
        />
      )}
    </div>
  );
}
