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


}
