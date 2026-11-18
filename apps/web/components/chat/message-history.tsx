"use client";

import { AlertCircle, LoaderCircle, MessageCircle } from "lucide-react";
import type { ChatMessage } from "@/lib/chat-api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTime, initials, userName, type MessageState } from "./chat-utils";

export function MessageHistory({
  state,
  error,
  messages,
  currentUserId,
  hasMore,
  loadingOlder,
  olderError,
  onLoadOlder,
  onRetry,
}: {
  state: MessageState;
  error: string | null;
  messages: ChatMessage[];
  currentUserId: string | null;
  hasMore: boolean;
  loadingOlder: boolean;
  olderError: string | null;
  onLoadOlder: () => void;
  onRetry: () => void;
}) {
  if (state === "loading") {
    return (
      <div role="status" aria-label="Loading messages" aria-busy="true" className="space-y-5 p-5">
        <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
        <Skeleton className="h-16 w-2/3 rounded-2xl" />
        <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <Empty className="flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon"><AlertCircle aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>Messages couldn’t load</EmptyTitle>
          <EmptyDescription>{error ?? "Check your connection and try again."}</EmptyDescription>
        </EmptyHeader>
        <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
      </Empty>
    );
  }

  if (state !== "ready") return null;

  if (messages.length === 0) {
    return (
      <Empty className="flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon"><MessageCircle aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>Send a message to start the conversation.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }


}
