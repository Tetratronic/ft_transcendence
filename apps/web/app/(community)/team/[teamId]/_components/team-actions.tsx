"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Settings } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { teamApi } from "../../_lib/team-api";
import type { Team, ViewerRole } from "../../_lib/types";
import { isApiStatus } from "@/lib/api-client";

/**
 * Role-based action buttons under the team header:
 * - manager -> Settings link
 * - member  -> Leave team dialog
 * - visitor -> Request to join (when open) or closed notice
 */
export default function TeamActions({
  team,
  role,
  canManage,
}: {
  team: Team;
  role: ViewerRole;
  canManage: boolean;
}) {
  const router = useRouter();
  const canRequestToJoin = !canManage && role === "visitor" && team.status;

  const [joinStatus, setJoinStatus] = useState<{ teamId: string; sent: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!canRequestToJoin) return;

    const controller = new AbortController();

    teamApi
      .getMyJoinRequest(team.id, controller.signal)
      .then((existing) => {
        if (!controller.signal.aborted) {
          setJoinStatus({
            teamId: team.id,
            sent: existing?.status === "PENDING" && !existing.expired,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setJoinStatus({ teamId: team.id, sent: false });
        }
      });

    return () => controller.abort();
  }, [canRequestToJoin, team.id]);

  const checkingRequest = canRequestToJoin && joinStatus?.teamId !== team.id;
  const requestSent = joinStatus?.teamId === team.id && joinStatus.sent;

  async function handleJoin() {
    if (sending || requestSent) return;
    setSending(true);
    setMessage("");

    try {
      await teamApi.sendJoinRequest(team.id);
      setJoinStatus({ teamId: team.id, sent: true });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Could not send the request. Try again.";
      const lower = errorMessage.toLowerCase();

      if (isApiStatus(err, 404) && lower.includes("team not found")) {
        router.replace("/team");
        return;
      }
      if (isApiStatus(err, 409)) {
        if (lower.includes("already sent")) {
          setJoinStatus({ teamId: team.id, sent: true });
          return;
        }
        if (lower.includes("already in this team") || lower.includes("closed")) {
          setMessage(errorMessage);
          return;
        }
        teamApi
          .getMyJoinRequest(team.id)
          .then((existing) => {
            setJoinStatus({
              teamId: team.id,
              sent: existing?.status === "PENDING" && !existing.expired,
            });
          })
          .catch(() => undefined);
      }
      if (errorMessage === "Request already sent") {
        setJoinStatus({ teamId: team.id, sent: true });
      } else {
        setMessage(errorMessage);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleLeave() {
    if (leaving) return;
    setLeaving(true);
    setMessage("");

    try {
      await teamApi.leave(team.id);
      setLeaveOpen(false);
      router.push("/team");
    } catch {
      setLeaveOpen(false);
      setMessage("Could not leave the team. Try again.");
      setLeaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {canManage && (
        <Link
          href={`/team/${team.id}/settings`}
          className={buttonVariants({ variant: "outline" })}
        >
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Link>
      )}

      {role === "member" && (
        <AlertDialog
          open={leaveOpen}
          onOpenChange={(open) => {
            if (!leaving) setLeaveOpen(open);
          }}
        >
          <AlertDialogTrigger render={<Button variant="outline" disabled={leaving} />}>
            {leaving ? "Leaving…" : "Leave team"}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Leave {team.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to leave <strong>{team.name}</strong>? You will need a new
                invite or join request to return.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={leaving}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={leaving}
                onClick={() => void handleLeave()}
              >
                {leaving ? "Leaving…" : "Leave team"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {canRequestToJoin && (
        <Button onClick={handleJoin} disabled={checkingRequest || sending || requestSent}>
          {sending ? "Sending…" : requestSent ? "Request sent" : "Request to join"}
        </Button>
      )}

      {!canManage && role === "visitor" && !team.status && (
        <p className="text-sm text-muted-foreground">
          This team is closed, you can not request to join.
        </p>
      )}

      {message && <p className="text-sm text-destructive">{message}</p>}
    </div>
  );
}
