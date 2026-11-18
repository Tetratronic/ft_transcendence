"use client";

import { AlertCircle, LoaderCircle, MessagesSquare } from "lucide-react";
import type { ChatConversation } from "@/lib/chat-api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTime, initials, userName, type ConversationListState } from "./chat-utils";

function ConversationLoading() {
  return (
    <div role="status" aria-label="Loading conversations" aria-busy="true" className="space-y-4 p-4">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConversationList({
  state,
  conversations,
  selectedId,
  nextCursor,
  hasMore,
  loadingMore,
  isSending,
  error,
  refreshError,
  onSelect,
  onRetry,
  onLoadMore,
}: {
  state: ConversationListState;
  conversations: ChatConversation[];
  selectedId: string | null;
  nextCursor: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  isSending: boolean;
  error: string | null;
  refreshError: string | null;
  onSelect: (conversation: ChatConversation) => void;
  onRetry: () => void;
  onLoadMore: () => void;
}) {
  if (state === "loading") return <ConversationLoading />;

  if (state === "error") {
    return (
      <Empty className="min-h-64 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon"><AlertCircle aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>Conversations couldn’t load</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
      </Empty>
    );
  }

  if (conversations.length === 0) {
    return (
      <Empty className="min-h-64 border-0 px-5">
        <EmptyHeader>
          <EmptyMedia variant="icon"><MessagesSquare aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>No conversations yet</EmptyTitle>
          <EmptyDescription>Start a direct conversation with one of your friends.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

}
