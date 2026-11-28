"use client";

import { useEffect, useState } from "react";
import { UserRoundCheck, UserRoundPlus } from "lucide-react";

import {
  acceptFriendRequest,
  getBlockedUsers,
  getFriends,
  sendFriendRequest,
} from "@/app/(community)/friends/friends-api";
import type {
  IncomingFriendRequest,
  OutgoingFriendRequest,
} from "@/app/(community)/friends/types";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { apiFetch } from "@/lib/api-client";

const FRIEND_REQUEST_ENDPOINTS = {
  outgoing: "/friends/requests/outgoing",
  pending: "/friends/requests/pending",
} as const;

type FriendRelation =
  | { status: "loading" }
  | { status: "none" }
  | { status: "friends" }
  | { status: "outgoing" }
  | { status: "incoming"; requestId: string }
  | { status: "blocked" };

/** Extracts an array from a Promise.allSettled entry, or [] if it failed. */
function settledArray<T>(result: PromiseSettledResult<T[]>): T[] {
  return result.status === "fulfilled" && Array.isArray(result.value) ? result.value : [];
}

async function fetchJsonArray<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const res = await apiFetch(path, { signal });
  return res.ok ? ((await res.json()) as T[]) : [];
}

async function resolveFriendRelation(
  targetUserId: string,
  signal: AbortSignal,
): Promise<FriendRelation> {
  const [friendsRes, blockedRes, outgoingRes, incomingRes] = await Promise.allSettled([
    getFriends(),
    getBlockedUsers(),
    fetchJsonArray<OutgoingFriendRequest>(FRIEND_REQUEST_ENDPOINTS.outgoing, signal),
    fetchJsonArray<IncomingFriendRequest>(FRIEND_REQUEST_ENDPOINTS.pending, signal),
  ]);

  if (settledArray(friendsRes).some((f) => f.friend?.id === targetUserId)) {
    return { status: "friends" };
  }
  if (settledArray(blockedRes).some((b) => b.user?.id === targetUserId)) {
    return { status: "blocked" };
  }
  if (settledArray(outgoingRes).some((r) => r.addresseeId === targetUserId)) {
    return { status: "outgoing" };
  }

  const incomingRequest = settledArray(incomingRes).find((r) => r.requesterId === targetUserId);
  if (incomingRequest) {
    return { status: "incoming", requestId: incomingRequest.id };
  }

  return { status: "none" };
}

export default function InviteFeat({ targetUserId }: { targetUserId: string | null }) {
  const { user: currentUser } = useCurrentUser();
  const [relationState, setRelationState] = useState<{
    key: string;
    relation: FriendRelation;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null);

  const isOwnProfile = Boolean(currentUser && targetUserId && currentUser.id === targetUserId);
  const relationKey =
    currentUser && targetUserId && !isOwnProfile ? `${currentUser.id}:${targetUserId}` : null;

  useEffect(() => {
    if (!relationKey || !targetUserId) return;
    const controller = new AbortController();

    resolveFriendRelation(targetUserId, controller.signal).then((relation) => {
      if (!controller.signal.aborted) {
        setRelationState({ key: relationKey, relation });
      }
    });

    return () => controller.abort();
  }, [relationKey, targetUserId]);

  const relation: FriendRelation =
    relationKey && relationState?.key === relationKey
      ? relationState.relation
      : { status: "loading" };

  const errorMessage =
    relationKey && errorState?.key === relationKey ? errorState.message : null;

  async function runAction(action: () => Promise<void>, nextRelation: FriendRelation, fallbackError: string) {
    if (!relationKey || busy) return;
    setBusy(true);
    setErrorState(null);
    try {
      await action();
      setRelationState({ key: relationKey, relation: nextRelation });
    } catch (error) {
      setErrorState({
        key: relationKey,
        message: error instanceof Error ? error.message : fallbackError,
      });
    } finally {
      setBusy(false);
    }
  }

  if (!relationKey || relation.status === "loading" || relation.status === "blocked") {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-1.5 sm:shrink-0 sm:items-end">
      {relation.status === "friends" && (
        <Button size="sm" variant="outline" disabled>
          <UserRoundCheck data-icon="inline-start" />
          Friends
        </Button>
      )}

      {relation.status === "none" && targetUserId && (
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            void runAction(
              async () => {
                await sendFriendRequest(targetUserId);
              },
              { status: "outgoing" },
              "Unable to send friend request.",
            )
          }
        >
          <UserRoundPlus data-icon="inline-start" />
          {busy ? "Sending…" : "Invite friend"}
        </Button>
      )}

      {relation.status === "outgoing" && (
        <Button size="sm" variant="outline" disabled>
          Request sent
        </Button>
      )}

      {relation.status === "incoming" && (
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            void runAction(
              async () => {
                await acceptFriendRequest(relation.requestId);
              },
              { status: "friends" },
              "Unable to accept friend request.",
            )
          }
        >
          <UserRoundCheck data-icon="inline-start" />
          {busy ? "Accepting…" : "Accept request"}
        </Button>
      )}

      {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
    </div>
  );
}
