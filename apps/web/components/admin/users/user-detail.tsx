"use client";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, Trash2 } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import type { AdminSession } from "@/lib/admin-session";
import {
  deleteAdminUser,
  setAdminUserBan,
  setAdminUserRole,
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
import { MemberSelect } from "./member-select";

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

  const self = user.id === actor.id;
  const manageable = !self && canManageRole(actor.role, user.role);
  const canAssignRole =
    hasPermission(permissions, "users.role.assign") && manageable;
  const canBan = hasPermission(permissions, "users.ban") && manageable;
  const canDelete = hasPermission(permissions, "users.delete") && manageable;

  const banned = Boolean(user.bannedAt);
  const roleOptions = Object.fromEntries(
    matrix.assignable.map((role) => [role, roleLabels[role]]),
  ) as Record<GlobalRole, string>;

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

  async function handleRoleChange(role: GlobalRole) {
    if (role === user.role) return;
    const adminWarning =
      role === "ADMIN" ? "\n\nThis grants full administrative access." : "";
    if (
      !window.confirm(
        `Change @${user.username}'s role from ${roleLabels[user.role]} to ${roleLabels[role]}?${adminWarning}`,
      )
    ) {
      return;
    }

    try {
      await setAdminUserRole(user.id, role);
      refreshWith(`Updated @${user.username} to ${roleLabels[role]}.`);
    } catch (err) {
      handleError(err);
    }
  }

  async function handleBanToggle() {
    const banning = !banned;
    if (
      !window.confirm(
        banning
          ? `Ban @${user.username}? They will immediately lose account access.`
          : `Unban @${user.username}? They will be able to sign in again.`,
      )
    ) {
      return;
    }

    try {
      await setAdminUserBan(user.id, banning);
      refreshWith(`${banning ? "Banned" : "Unbanned"} @${user.username}.`);
    } catch (err) {
      handleError(err);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete @${user.username}? This permanently removes the account and cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await deleteAdminUser(user.id);
      toast.success(`Deleted @${user.username}.`);
      onDeleted();
    } catch (err) {
      handleError(err);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {canAssignRole && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">Account</h3>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground">Role</p>
            <MemberSelect
              label={`Role for @${user.username}`}
              value={user.role}
              options={roleOptions}
              onChange={(role) => void handleRoleChange(role)}
            />
          </div>
        </section>
      )}

      {(canBan || canDelete) && (
        <section className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 className="text-sm font-medium">Actions</h3>
          {canBan && (
            <Button
              variant={banned ? "outline" : "destructive"}
              onClick={() => void handleBanToggle()}
            >
              <Ban data-icon="inline-start" aria-hidden="true" />
              {banned ? "Unban member" : "Ban member"}
            </Button>
          )}

          {canDelete && (
            <Button variant="destructive" onClick={() => void handleDelete()}>
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              Delete account
            </Button>
          )}
        </section>
      )}

      {!canAssignRole && !canBan && !canDelete && (
        <p className="text-sm text-muted-foreground">
          You can view this account but cannot change it with your role.
        </p>
      )}
    </div>
  );
}
