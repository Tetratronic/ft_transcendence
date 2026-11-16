"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, ShieldCheck } from "lucide-react";
import type { CurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "./confirm-action";
import { canBanUser } from "@/lib/moderation-permissions";
import {
  getModerationUser,
  setUserBan,
  type ModerationUser,
} from "@/lib/moderation-api";

export function BanUserButton({
  userId,
  actor,
}: {
  userId: string;
  actor: CurrentUser | null;
}) {
  const [target, setTarget] = useState<ModerationUser | null>(null);
  const [confirming, setConfirming] = useState(false);
  const targetVersion = useRef(0);
  const eligible =
    actor &&
    (actor.role === "ADMIN" || actor.role === "SUPERADMIN") &&
    actor.id !== userId;

  useEffect(() => {
    if (!eligible) return;
    const controller = new AbortController();
    const version = targetVersion.current;
    getModerationUser(userId, controller.signal)
      .then((user) => {
        // A successful mutation event supersedes this initial snapshot.
        if (!controller.signal.aborted && version === targetVersion.current)
          setTarget(user);
      })
      .catch(() => {
        /* Fail closed when moderation state is unavailable. */
      });
    return () => controller.abort();
  }, [eligible, userId]);

  useEffect(() => {
    if (!eligible) return;
    function sync(event: Event) {
      const user = (event as CustomEvent<ModerationUser>).detail;
      if (user.id === userId) {
        targetVersion.current += 1;
        setTarget(user);
      }
    }
    window.addEventListener("moderation-user-updated", sync);
    return () => window.removeEventListener("moderation-user-updated", sync);
  }, [eligible, userId]);

  if (
    !eligible ||
    !target ||
    target.id !== userId ||
    !canBanUser(actor, target)
  )
    return null;
  const banned = Boolean(target.bannedAt);
  return (
    <>
      <Button
        size="sm"
        variant={banned ? "outline" : "destructive"}
        onClick={() => setConfirming(true)}
      >
        {banned ? (
          <ShieldCheck aria-hidden="true" />
        ) : (
          <Ban aria-hidden="true" />
        )}
        {banned ? "Unban user" : "Ban user"}
      </Button>
      {confirming && (
        <ConfirmAction
          title={`${banned ? "Unban" : "Ban"} @${target.username}?`}
          description={
            banned
              ? "This member will be able to sign in again."
              : "This member will lose access to their account immediately. Their posts and comments will remain until removed."
          }
          label={banned ? "Unban user" : "Ban user"}
          reason={!banned}
          destructive={!banned}
          onClose={() => setConfirming(false)}
          onConfirm={async (reason) => {
            const user = await setUserBan(userId, !banned, reason);
            setTarget(user);
            window.dispatchEvent(
              new CustomEvent("moderation-user-updated", { detail: user }),
            );
          }}
        />
      )}
    </>
  );
}
