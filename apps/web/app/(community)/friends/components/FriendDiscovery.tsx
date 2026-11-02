"use client";

import { useEffect, useState } from "react";
import { UserRoundCheck, UserRoundPlus } from "lucide-react";
import { API_URL } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { acceptFriendRequest, discoverUsers, sendFriendRequest } from "../friends-api";
import type { DiscoverUsersResponse, DiscoveredUser } from "../types";

const PAGE_SIZE = 20;

function profileImageUrl(imageUrl: string) {
  return /^(https?:\/\/|\/)/.test(imageUrl) ? imageUrl : `${API_URL}/avatar/${encodeURIComponent(imageUrl)}`;
}

function displayName(user: DiscoveredUser) {
  return [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") || user.username;
}

function DiscoveryLoading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading people…</span>
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
        </div>
      ))}
    </div>
  );
}

export function FriendDiscovery({
  onRequestSent,
  onFriendAccepted,
}: {
  onRequestSent: () => void;
  onFriendAccepted: () => void;
}) {
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadResult, setLoadResult] = useState<{
    key: string;
    data: DiscoverUsersResponse | null;
    error: string | null;
  } | null>(null);
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const resourceKey = `${page}:${refreshKey}`;

  useEffect(() => {
    const controller = new AbortController();
    discoverUsers(page, PAGE_SIZE, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setLoadResult({ key: resourceKey, data, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadResult({
            key: resourceKey,
            data: null,
            error: error instanceof Error ? error.message : "Unable to load people.",
          });
        }
      });

    return () => controller.abort();
  }, [page, refreshKey, resourceKey]);

  const currentResult = loadResult?.key === resourceKey ? loadResult : null;
  const loading = currentResult === null;

  async function invite(user: DiscoveredUser) {
    setActingUserId(user.id);
    setActionError(null);
    try {
      if (user.relationship.status === "NONE") {
        await sendFriendRequest(user.id);
        onRequestSent();
      } else if (user.relationship.status === "INCOMING_REQUEST") {
        await acceptFriendRequest(user.relationship.requestId);
        onFriendAccepted();
      } else {
        return;
      }
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update this friend request.");
    } finally {
      setActingUserId(null);
    }
  }

  if (loading) return <DiscoveryLoading />;

  if (currentResult?.error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert variant="destructive"><AlertDescription>{currentResult.error}</AlertDescription></Alert>
        <Button variant="outline" onClick={() => setRefreshKey((key) => key + 1)}>Try again</Button>
      </div>
    );
  }

  const data = currentResult?.data;
  const users = data?.data ?? [];
  if (data && data.total === 0) {
    return (
      <Empty className="min-h-64 border border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><UserRoundPlus aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>No people to discover</EmptyTitle>
          <EmptyDescription>There are no other people available to connect with right now.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <section aria-label="Discover people" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Browse community members and invite people to connect.
      </p>
      {actionError && <Alert variant="destructive"><AlertDescription>{actionError}</AlertDescription></Alert>}
      {users.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {users.map((user) => {
            const name = displayName(user);
            const status = user.relationship.status;
            const buttonLabel = status === "FRIENDS"
              ? "Friends"
              : status === "OUTGOING_REQUEST"
                ? "Request sent"
                : status === "INCOMING_REQUEST"
                  ? "Accept request"
                  : "Invite";
            const canAct = status === "NONE" || status === "INCOMING_REQUEST";

            return (
              <li key={user.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar size="lg">
                    {user.profile?.imageUrl && <AvatarImage src={profileImageUrl(user.profile.imageUrl)} alt="" />}
                    <AvatarFallback>{name.trim().slice(0, 2).toUpperCase() || "?"}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{name}</p>
                    <p className="truncate text-sm text-muted-foreground">@{user.username}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={canAct ? "default" : "outline"}
                  disabled={!canAct || actingUserId !== null}
                  onClick={() => void invite(user)}
                  className="sm:shrink-0"
                >
                  {status === "INCOMING_REQUEST" && <UserRoundCheck data-icon="inline-start" />}
                  {status === "NONE" && <UserRoundPlus data-icon="inline-start" />}
                  {buttonLabel}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty className="min-h-48 border border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><UserRoundPlus aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>No more people on this page</EmptyTitle>
            <EmptyDescription>Try the previous page or check back later.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {data && data.totalPages > 1 && (
        <nav aria-label="People pages" className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || actingUserId !== null}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages || actingUserId !== null}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </section>
  );
}
