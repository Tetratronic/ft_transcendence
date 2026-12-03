"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { useRealtime } from "@/components/realtime-provider";
import { useApiResource } from "@/hooks/use-api-resource";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { Friendship } from "../types";
import { RequestUser } from "./FriendRequests";
import { blockUser, removeFriend } from "../friends-api";

// Helper functions, trim the name, take the first two char.to_upper. If the name is empty, return "?"


function FriendsLoading() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FriendsList({
  refreshKey = 0,
  onUserRemoved,
  onUserBlocked,
}: {
  refreshKey?: number;
  onUserRemoved?: () => void;
  onUserBlocked?: () => void;
}) {
  /* useApiResource: has 4 properties - data, loading, error, reload */
  const friends = useApiResource<Friendship[]>("/friends");
  const { data: friendsData, reload: reloadFriends } = friends;
  const { socket } = useRealtime();
  const [presence, setPresence] = useState<{
    base: Friendship[] | null;
    overrides: Record<string, boolean>;
  }>({ base: null, overrides: {} });
  const [actingFriendshipId, setActingFriendshipId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  /* useEffect: if any changes to refreshKey, reload the friends list
  abstruct: if any change to dependency array do the effect code */
  useEffect(() => {
    if (refreshKey > 0)
      reloadFriends();
  }, [refreshKey, reloadFriends]);

  useEffect(() => {
    if (!socket) return;

    let connectedOnce = socket.connected;
    const handleConnect = () => {
      if (connectedOnce) reloadFriends();
      connectedOnce = true;
    };

    socket.on("connect", handleConnect);
    return () => {
      socket.off("connect", handleConnect);
    };
  }, [socket, reloadFriends]);

  useEffect(() => {
    if (!socket) return;

    const handlePresence = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setPresence((current) => ({
        base: friendsData,
        overrides:
          current.base === friendsData
            ? { ...current.overrides, [userId]: isOnline }
            : { [userId]: isOnline },
      }));
    };

    socket.on("friends.presence.changed", handlePresence);
    return () => {
      socket.off("friends.presence.changed", handlePresence);
    };
  }, [socket, friendsData]);

  const presenceOverrides = presence.base === friendsData ? presence.overrides : {};

  async function handleRemove(friendshipId: string) {
    setActingFriendshipId(friendshipId);
    setActionError(null);
    try {
      await removeFriend(friendshipId);
      friends.reload();
      onUserRemoved?.();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to remove this friend.");
    } finally {
      setActingFriendshipId(null);
    }
  }

  async function handleBlock(friendshipId: string, userId: string) {
    setActingFriendshipId(friendshipId);
    setActionError(null);
    try {
      await blockUser(userId);
      friends.reload();
      onUserBlocked?.();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to block this friend.");
    } finally {
      setActingFriendshipId(null);
    }
  }

  if (friends.loading)
    return <FriendsLoading />;

  if (friends.error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert variant="destructive">
          <AlertDescription>{friends.error}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={friends.reload}>Try again</Button>
      </div>
    );
  }

  if (!friends.data || friends.data.length === 0) {
    return (
      <Empty className="min-h-64 border border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><Users aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>No friends yet</EmptyTitle>
          <EmptyDescription>Find people in the community and send a friend request to get started.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <section>
      {actionError && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{friends.data.length} {friends.data.length === 1 ? "friend" : "friends"}</h2>
        <Button variant="outline" size="sm" disabled={friends.loading} onClick={friends.reload}>Refresh</Button>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {friends.data.map(({ friendshipId, friend }) => {
          const isOnline = presenceOverrides[friend.id] ?? friend.isOnline;
          return (
            <li key={friendshipId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <RequestUser user={friend} isOnline={isOnline} />
              <div className="flex flex-wrap gap-2 sm:shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actingFriendshipId !== null}
                  onClick={() => void handleRemove(friendshipId)}
                >
                  Remove friend
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actingFriendshipId !== null}
                  onClick={() => void handleBlock(friendshipId, friend.id)}
                >
                  Block
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
