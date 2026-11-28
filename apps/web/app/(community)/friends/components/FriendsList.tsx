"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { useApiResource } from "@/hooks/use-api-resource";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { Friendship } from "../types";
import { RequestUser } from "./FriendRequests";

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

export function FriendsList({ refreshKey = 0 }: { refreshKey?: number }) {
  /* useApiResource: has 4 properties - data, loading, error, reload */
  const friends = useApiResource<Friendship[]>("/friends");

  /* useEffect: if any changes to refreshKey, reload the friends list
  abstruct: if any change to dependency array do the effect code */
  useEffect(() => {
    if (refreshKey > 0)
      friends.reload();
  }, [refreshKey]);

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
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{friends.data.length} {friends.data.length === 1 ? "friend" : "friends"}</h2>
        <Button variant="outline" size="sm" disabled={friends.loading} onClick={friends.reload}>Refresh</Button>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {friends.data.map(({ friendshipId, friend }) => {
          const profileHref = friend.profile?.id
            ? `/profile/${encodeURIComponent(friend.profile.id)}`
            : null;
          return (
            <li key={friendshipId}>
              {profileHref ? (
                <Link
                  href={profileHref}
                  className="group flex items-center gap-3 p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <RequestUser user={friend} interactive={false} />
                </Link>
              ) : (
                <div className="flex items-center gap-3 p-4">
                  <RequestUser user={friend} interactive={false} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
