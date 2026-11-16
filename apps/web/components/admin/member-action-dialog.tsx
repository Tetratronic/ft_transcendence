"use client";

import { useRouter } from "next/navigation";
import { ConfirmAction } from "@/components/moderation/confirm-action";
import { roleLabels, type GlobalRole } from "@/lib/moderation-permissions";
import { setUserBan, setUserRole, type ManagedUser } from "@/lib/moderation-api";
import { ApiError } from "@/lib/posts-api";

export type MemberAction =
  { user: ManagedUser; kind: "ban" } | { user: ManagedUser; kind: "role"; role: GlobalRole };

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
  const label = action.kind === "role" ? "Change role" : banning ? "Ban user" : "Unban user";
  const description =
    action.kind === "role"
      ? `Their role will change from ${roleLabels[user.role]} to ${roleLabels[action.role]}.${action.role === "SUPERADMIN" ? " This grants full administrative access, including role management." : ""}`
      : banning
        ? "This member will immediately lose account access. Their existing content will remain."
        : "This member will be able to sign in again.";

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
          if (action.kind === "role") await setUserRole(user.id, action.role);
          else await setUserBan(user.id, banning, reason);
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            // Re-run the server page's access check when permissions may have changed.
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
