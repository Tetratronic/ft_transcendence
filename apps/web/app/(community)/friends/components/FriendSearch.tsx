"use client";

import { useEffect, useState } from "react";
import { Search, UserRoundPlus, UserRoundX } from "lucide-react";
import { useApiResource } from "@/hooks/use-api-resource";
import { API_URL } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { blockUser, sendFriendRequest } from "../friends-api";
import type { FriendSearchResult } from "../types";

function profileImageUrl(imageUrl: string) {
  return /^(https?:\/\/|\/)/.test(imageUrl) ? imageUrl : `${API_URL}/avatar/${encodeURIComponent(imageUrl)}`;
}

function displayName(user: FriendSearchResult) {
  return [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") || user.username;
}

function SearchLoading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Searching for people…</span>
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
        </div>
      ))}
    </div>
  );
}

export function FriendSearch({
  onRequestSent,
  onUserBlocked,
}: {
  onRequestSent: () => void;
  onUserBlocked: () => void;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [sentUserIds, setSentUserIds] = useState<Set<string>>(() => new Set());
  const [blockedUserIds, setBlockedUserIds] = useState<Set<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const normalizedQuery = query.trim();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(normalizedQuery), 300);
    return () => window.clearTimeout(timeout);
  }, [normalizedQuery]);

  const searchPath = debouncedQuery
    ? `/friends/search?q=${encodeURIComponent(debouncedQuery)}`
    : null;
  const results = useApiResource<FriendSearchResult[]>(searchPath);
  const waitingForDebounce = normalizedQuery !== debouncedQuery;

  async function sendRequest(userId: string) {
    setActingUserId(userId);
    setActionError(null);
    try {
      await sendFriendRequest(userId);
      setSentUserIds((current) => new Set(current).add(userId));
      onRequestSent();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to send the friend request.");
    } finally {
      setActingUserId(null);
    }
  }

  async function blockPerson(userId: string) {
    setActingUserId(userId);
    setActionError(null);
    try {
      await blockUser(userId);
      setBlockedUserIds((current) => new Set(current).add(userId));
      onUserBlocked();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to block this person.");
    } finally {
      setActingUserId(null);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div>
        <label htmlFor="friend-search" className="mb-2 block text-sm font-medium">Search by username</label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="friend-search"
            type="search"
            autoComplete="off"
            placeholder="Enter a username…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActionError(null);
            }}
            className="h-10 pl-9"
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Search results update as you type.</p>
      </div>

      {actionError && <Alert variant="destructive"><AlertDescription>{actionError}</AlertDescription></Alert>}

      {!normalizedQuery ? (
        <Empty className="min-h-48 border border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Search aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Find people</EmptyTitle>
            <EmptyDescription>Enter a username to search for people in the community.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : waitingForDebounce || results.loading ? (
        <SearchLoading />
      ) : results.error ? (
        <div className="flex flex-col items-start gap-3">
          <Alert variant="destructive"><AlertDescription>{results.error}</AlertDescription></Alert>
          <Button variant="outline" onClick={results.reload}>Try again</Button>
        </div>
      ) : results.data?.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {results.data.map((user) => {
            const name = displayName(user);
            const requestSent = sentUserIds.has(user.id);
            const isBlocked = blockedUserIds.has(user.id);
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
                <div className="flex flex-wrap gap-2 sm:shrink-0">
                  <Button
                    size="sm"
                    variant={requestSent ? "outline" : "default"}
                    disabled={requestSent || isBlocked || actingUserId !== null}
                    onClick={() => void sendRequest(user.id)}
                  >
                    {isBlocked ? "Blocked" : requestSent ? "Request sent" : (
                      <><UserRoundPlus data-icon="inline-start" />Add friend</>
                    )}
                  </Button>
                  {!isBlocked && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingUserId !== null}
                      onClick={() => void blockPerson(user.id)}
                    >
                      <UserRoundX data-icon="inline-start" />Block
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty className="min-h-48 border border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Search aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>No people found</EmptyTitle>
            <EmptyDescription>Try searching with a different username.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}
