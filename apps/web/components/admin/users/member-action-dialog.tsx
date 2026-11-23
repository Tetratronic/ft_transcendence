"use client";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ConfirmAction } from "@/components/moderation/confirm-action";
import { roleLabels, type GlobalRole } from "@/lib/admin-permissions";
import {
  setAdminUserBan,
  setAdminUserRole,
  type AdminUser,
} from "@/lib/admin-api";
import { ApiError } from "@/lib/posts-api";

export type MemberAction =
  | { user: AdminUser; kind: "ban" }
  | { user: AdminUser; kind: "role"; role: GlobalRole };

export function MemberActionDialog({
  action,
  onClose,
  onSuccess,
}: {
  action: MemberAction;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const router = useRouter();
  const { user } = action;
  const banning = action.kind === "ban" && !user.bannedAt;
  const label =
    action.kind === "role" ? "Change role" : banning ? "Ban user" : "Unban user";
  const roleDescription =
    action.kind === "role"
      ? `Their role will change from ${roleLabels[user.role]} to ${
          roleLabels[action.role]
        }.${action.role === "ADMIN" ? " This grants full administrative access, including role management." : ""}`
      : null;
  const description =
    roleDescription ??
    (banning
      ? "This member will immediately lose account access. Their existing content will remain."
      : "This member will be able to sign in again.");

  return (
    <ConfirmAction
      title={`${action.kind === "role" ? "Change role for" : banning ? "Ban" : "Unban"} @${user.username}?`}
      description={description}
      label={label}
      reason={banning}
      destructive={banning}
      onClose={onClose}
      onConfirm={async (reason) => {
        try {
          if (action.kind === "role")
            await setAdminUserRole(user.id, action.role);
          else await setAdminUserBan(user.id, banning, reason);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not update this account.");
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            router.replace("/dashboard");
            router.refresh();
          }
          throw err;
        }
        onSuccess(
          action.kind === "role"
            ? `Updated @${user.username} to ${roleLabels[action.role]}.`
            : `${banning ? "Banned" : "Unbanned"} @${user.username}.`,
        );
      }}
    />
  );
}
