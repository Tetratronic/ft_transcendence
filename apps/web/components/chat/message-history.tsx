"use client";

import { Fragment } from "react";
import { AlertCircle, LoaderCircle, MessageCircle } from "lucide-react";
import type { ChatDisplayMessage } from "@/lib/chat-api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatTime, initials, userName, type MessageState } from "./chat-utils";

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
}: {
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

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="flex-1">
        <MessageScrollerViewport
          role="log"
          aria-label="Conversation messages"
          aria-live="polite"
          preserveScrollOnPrepend
          className="px-4"
        >
          <MessageScrollerContent className="gap-4 py-6">
            {hasMore && (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={loadingOlder}
                  onClick={onLoadOlder}
                >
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
            <MessageGroup className="gap-4">
              {messages.map((message, index) => {
                const isMine = message.senderId === currentUserId;
                const senderName = isMine ? "You" : userName(message.sender);
                const date = new Date(message.createdAt).toDateString();
                const previousDate = index > 0
                  ? new Date(messages[index - 1].createdAt).toDateString()
                  : null;
                const showDateSeparator = date !== previousDate;

                return (
                  <Fragment key={message.id}>
                    {showDateSeparator && (
                      <div className="flex items-center gap-3 pb-1 pt-1" aria-label={formatDate(message.createdAt)}>
                        <span className="h-px flex-1 bg-border/60" />
                        <time
                          dateTime={message.createdAt}
                          className="text-[11px] font-medium text-muted-foreground"
                        >
                          {formatDate(message.createdAt)}
                        </time>
                        <span className="h-px flex-1 bg-border/60" />
                      </div>
                    )}
                    <MessageScrollerItem
                      messageId={message.id}
                      scrollAnchor={isMine}
                    >
                      <Message align={isMine ? "end" : "start"} className="gap-2">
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
                          <Bubble
                            align={isMine ? "end" : "start"}
                            variant={isMine ? "default" : "muted"}
                          >
                            <BubbleContent>
                              {message.replyTo && (
                                <p className="mb-1 border-s-2 border-current/30 ps-2 text-xs opacity-80">
                                  Replying to: {message.replyTo.content ?? "Deleted message"}
                                </p>
                              )}
                              {message.content ?? (
                                <span className="italic opacity-75">This message was deleted</span>
                              )}
                            </BubbleContent>
                          </Bubble>
                          {message.sendState === "pending" && (
                            <span role="status" className="text-end text-[11px] text-muted-foreground">
                              Sending…
                            </span>
                          )}
                          {message.sendState === "failed" && (
                            <span role="alert" className="text-end text-[11px] text-destructive">
                              Not sent
                            </span>
                          )}
                          {isMine && message.sendState !== "pending" && message.sendState !== "failed" && message.id === peerReadMessageId && (
                            <span className="text-end text-[11px] text-muted-foreground">Seen</span>
                          )}
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  </Fragment>
                );
              })}
            </MessageGroup>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
