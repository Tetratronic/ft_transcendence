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


  return (
    <div className="pb-3">
      {refreshError && (
        <Alert variant="destructive" className="mx-3 my-2">
          <AlertDescription>{refreshError}</AlertDescription>
        </Alert>
      )}
      <ul className="space-y-1 px-2">
        {conversations.map((conversation) => {
          const participant = conversation.participant;
          const name = userName(participant);
          const preview = conversation.lastMessage?.content ?? (
            conversation.lastMessage ? "Message deleted" : "No messages yet"
          );
          const selected = conversation.conversationId === selectedId;

          return (
            <li key={conversation.conversationId}>
              <button
                type="button"
                disabled={isSending}
                aria-current={selected ? "true" : undefined}
                onClick={() => onSelect(conversation)}
                className="flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 aria-current:bg-muted"
              >
                <Avatar className="size-11">
                  {participant?.profile?.imageUrl && (
                    <AvatarImage src={participant.profile.imageUrl} alt="" />
                  )}
                  <AvatarFallback>{initials(name)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium">{name}</span>
                      {participant && (
                        <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            aria-hidden="true"
                            className={`size-2 rounded-full ${participant.isOnline ? "bg-emerald-500" : "bg-muted-foreground/50"}`}
                          />
                          {participant.isOnline ? "Online" : "Offline"}
                        </span>
                      )}
                    </span>
                    <time className="shrink-0 text-[11px] text-muted-foreground">
                      {formatTime(conversation.lastMessageAt)}
                    </time>
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-muted-foreground">{preview}</span>
                    {conversation.unreadCount > 0 && (
                      <Badge variant="default" className="min-w-5 justify-center px-1.5">
                        {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                      </Badge>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {hasMore && nextCursor && (
        <div className="px-3 pt-3">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            disabled={loadingMore || isSending}
            onClick={onLoadMore}
          >
            {loadingMore && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            Load more conversations
          </Button>
        </div>
      )}
    </div>
  );
}
