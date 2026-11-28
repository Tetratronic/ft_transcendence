"use client";

import { useLayoutEffect, useRef } from "react";
import { AlertCircle, ArrowDownIcon, LoaderCircle, MessageCircle } from "lucide-react";
import { MessageScroller as Scroller, useMessageScroller } from "@shadcn/react/message-scroller";
import type { ChatDisplayMessage } from "@/lib/chat-api";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Message, MessageAvatar, MessageContent, MessageHeader } from "@/components/ui/message";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatTime, initials, userName, type MessageState } from "./chat-utils";

export type MessageHistoryProps = {
  state: MessageState;
  error: string | null;
  messages: ChatDisplayMessage[];
  currentUserId: string | null;
  hasMore: boolean;
  loadingOlder: boolean;
  olderError: string | null;
  peerReadMessageId: string | null;
  onLoadOlder: () => void;
  onRetry: () => void;
};

const VIEWPORT_CLASS_NAME = cn(
  "size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain contain-content px-4",
  "scroll-fade-b scrollbar-thin scrollbar-gutter-stable",
  "data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent",
  "data-pending-scroll:invisible",
);

const SCROLL_TO_END_BUTTON_CLASS_NAME = cn(
  "absolute bottom-3 inset-s-1/2 -translate-x-1/2 rtl:translate-x-1/2",
  "border-border bg-background text-foreground hover:bg-muted hover:text-foreground",
  "transition-[translate,scale,opacity] duration-200",
  "data-[active=false]:pointer-events-none data-[active=false]:translate-y-full data-[active=false]:scale-95 data-[active=false]:opacity-0",
  "data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)]",
  "data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100",
  "data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)]",
);

function getCalendarDayKey(value: string) {
  return new Date(value).toDateString();
}

function getMessageKey(message: ChatDisplayMessage) {
  return message.clientMessageId ?? message.id;
}

function ScrollToLatest({
  latestMessageKey,
  latestMessageIsMine,
}: {
  latestMessageKey: string | null;
  latestMessageIsMine: boolean;
}) {
  const { scrollToEnd } = useMessageScroller();
  const didMountScroll = useRef(false);
  const previousLatestKey = useRef<string | null>(latestMessageKey);

  useLayoutEffect(() => {
    if (!didMountScroll.current) {
      scrollToEnd({ behavior: "auto" });
      didMountScroll.current = true;
      previousLatestKey.current = latestMessageKey;
      return;
    }

    if (latestMessageKey && latestMessageKey !== previousLatestKey.current && latestMessageIsMine) {
      scrollToEnd({ behavior: "auto" });
    }
    previousLatestKey.current = latestMessageKey;
  }, [latestMessageIsMine, latestMessageKey, scrollToEnd]);

  return null;
}

function MessageHistoryLoading() {
  return (
    <div role="status" aria-label="Loading messages" aria-busy="true" className="space-y-5 p-5">
      <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
      <Skeleton className="h-16 w-2/3 rounded-2xl" />
      <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
    </div>
  );
}

function MessageHistoryError({
  error,
  onRetry,
}: {
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <Empty className="flex-1 border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertCircle aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Messages couldn’t load</EmptyTitle>
        <EmptyDescription>{error ?? "Check your connection and try again."}</EmptyDescription>
      </EmptyHeader>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </Empty>
  );
}

function MessageHistoryEmpty() {
  return (
    <Empty className="flex-1 border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <MessageCircle aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No messages yet</EmptyTitle>
        <EmptyDescription>Send a message to start the conversation.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function OlderMessagesControls({
  hasMore,
  loadingOlder,
  olderError,
  onLoadOlder,
}: {
  hasMore: boolean;
  loadingOlder: boolean;
  olderError: string | null;
  onLoadOlder: () => void;
}) {
  if (!hasMore && !olderError) return null;

  return (
    <>
      {hasMore && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" disabled={loadingOlder} onClick={onLoadOlder}>
            {loadingOlder && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            Load older messages
          </Button>
        </div>
      )}
      {olderError && (
        <Alert variant="destructive">
          <AlertDescription>{olderError}</AlertDescription>
        </Alert>
      )}
    </>
  );
}

function DateSeparator({ createdAt }: { createdAt: string }) {
  const label = formatDate(createdAt);
  if (!label) return null;

  return (
    <div className="flex items-center gap-3 py-1" aria-label={label}>
      <span className="h-px flex-1 bg-border/60" />
      <time dateTime={createdAt} className="text-[11px] font-medium text-muted-foreground">
        {label}
      </time>
      <span className="h-px flex-1 bg-border/60" />
    </div>
  );
}

function MessageStatus({
  isMine,
  sendState,
  isRead,
}: {
  isMine: boolean;
  sendState: ChatDisplayMessage["sendState"];
  isRead: boolean;
}) {
  if (sendState === "pending") {
    return (
      <span role="status" className="text-end text-[11px] text-muted-foreground">
        Sending…
      </span>
    );
  }

  if (sendState === "failed") {
    return (
      <span role="alert" className="text-end text-[11px] text-destructive">
        Not sent
      </span>
    );
  }

  if (isMine && isRead) {
    return <span className="text-end text-[11px] text-muted-foreground">Seen</span>;
  }

  return null;
}

function MessageBubbleBody({ message }: { message: ChatDisplayMessage }) {
  return (
    <BubbleContent>
      {message.replyTo && (
        <p className="mb-1 border-s-2 border-current/30 ps-2 text-xs opacity-80">
          Replying to: {message.replyTo.content ?? "Deleted message"}
        </p>
      )}
      {message.content ?? <span className="italic opacity-75">This message was deleted</span>}
    </BubbleContent>
  );
}

function MessageItem({
  message,
  isMine,
  isRead,
  showDateSeparator,
}: {
  message: ChatDisplayMessage;
  isMine: boolean;
  isRead: boolean;
  showDateSeparator: boolean;
}) {
  const senderName = isMine ? "You" : userName(message.sender);
  const align = isMine ? "end" : "start";

  return (
    <Scroller.Item
      messageId={message.id}
      className="flex min-w-0 shrink-0 flex-col gap-3"
    >
      {showDateSeparator && <DateSeparator createdAt={message.createdAt} />}
      <Message align={align} className="gap-2">
        {!isMine && (
          <MessageAvatar>
            <Avatar className="size-8">
              {message.sender.profile?.imageUrl && (
                <AvatarImage src={message.sender.profile.imageUrl} alt="" />
              )}
              <AvatarFallback>{initials(senderName)}</AvatarFallback>
            </Avatar>
          </MessageAvatar>
        )}
        <MessageContent className="max-w-[min(82%,34rem)] gap-1">
          <MessageHeader className="gap-2">
            <span>{senderName}</span>
            <time dateTime={message.createdAt} className="font-normal">
              {formatTime(message.createdAt)}
            </time>
          </MessageHeader>
          <Bubble align={align} variant={isMine ? "default" : "muted"}>
            <MessageBubbleBody message={message} />
          </Bubble>
          <MessageStatus isMine={isMine} sendState={message.sendState} isRead={isRead} />
        </MessageContent>
      </Message>
    </Scroller.Item>
  );
}

function ScrollToEndButton() {
  return (
    <Scroller.Button
      direction="end"
      className={SCROLL_TO_END_BUTTON_CLASS_NAME}
      render={<Button variant="secondary" size="icon-sm" />}
    >
      <ArrowDownIcon aria-hidden="true" />
      <span className="sr-only">Scroll to end</span>
    </Scroller.Button>
  );
}

export function MessageHistory({
  state,
  error,
  messages,
  currentUserId,
  hasMore,
  loadingOlder,
  olderError,
  peerReadMessageId,
  onLoadOlder,
  onRetry,
}: MessageHistoryProps) {
  if (state === "loading") return <MessageHistoryLoading />;
  if (state === "error") return <MessageHistoryError error={error} onRetry={onRetry} />;
  if (state !== "ready") return null;
  if (messages.length === 0) return <MessageHistoryEmpty />;

  const latestMessage = messages.at(-1) ?? null;
  const latestMessageKey = latestMessage ? getMessageKey(latestMessage) : null;
  const latestMessageIsMine = Boolean(
    latestMessage &&
      (latestMessage.senderId === currentUserId || latestMessage.sendState === "pending"),
  );

  return (
    <Scroller.Provider autoScroll defaultScrollPosition="end">
      <ScrollToLatest
        latestMessageKey={latestMessageKey}
        latestMessageIsMine={latestMessageIsMine}
      />
      <Scroller.Root className="group/message-scroller relative flex size-full min-h-0 flex-1 flex-col overflow-hidden">
        <Scroller.Viewport
          role="log"
          aria-label="Conversation messages"
          aria-live="polite"
          preserveScrollOnPrepend
          className={VIEWPORT_CLASS_NAME}
        >
          <Scroller.Content className="flex h-max min-h-full flex-col justify-end gap-3 pt-4 pb-2">
            <OlderMessagesControls
              hasMore={hasMore}
              loadingOlder={loadingOlder}
              olderError={olderError}
              onLoadOlder={onLoadOlder}
            />
            {messages.map((message, index) => {
              const previousMessage = index > 0 ? messages[index - 1] : null;
              const showDateSeparator =
                !previousMessage ||
                getCalendarDayKey(message.createdAt) !== getCalendarDayKey(previousMessage.createdAt);

              return (
                <MessageItem
                  key={getMessageKey(message)}
                  message={message}
                  isMine={message.senderId === currentUserId}
                  isRead={message.id === peerReadMessageId}
                  showDateSeparator={showDateSeparator}
                />
              );
            })}
          </Scroller.Content>
        </Scroller.Viewport>
        <ScrollToEndButton />
      </Scroller.Root>
    </Scroller.Provider>
  );
}
