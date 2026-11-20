"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, type KeyboardEvent } from "react";
import {
  AlertCircle,
  ChevronLeft,
  LoaderCircle,
  Lock,
  MessageCircle,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
  MessageHeader,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { TeamChatUser } from "@/lib/team-chat-api";
import { getRole } from "../_lib/get-role";
import { IMAGE_BASE } from "../_lib/team-api";
import type { Team, TeamMember } from "../settings/_lib/types";
import { useTeamChat } from "./_lib/use-team-chat";

function displayUserName(user: TeamChatUser) {
  return user.profile?.name?.trim() || user.username || "Unknown user";
}

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function resolveTeamImage(imageUrl?: string) {
  if (!imageUrl) return null;
  if (/^https?:\/\//.test(imageUrl) || imageUrl.startsWith("/")) {
    return imageUrl;
  }
  return `${IMAGE_BASE}${imageUrl}`;
}

export default function TeamChatView({
  team,
  members,
}: {
  team: Team;
  members: TeamMember[];
}) {
  const router = useRouter();
  const { user, loading: authLoading } = useCurrentUser();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, router, user]);

  const role = user
    ? getRole(
        { id: user.id, userName: user.username, email: "" },
        team,
        members,
      )
    : "visitor";
  const isMember = Boolean(user) && (role === "admin" || role === "member");

  const chat = useTeamChat({
    teamId: team.id,
    userId: user?.id ?? null,
    enabled: isMember,
  });

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-4xl flex-col gap-4 p-6">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-24 w-2/3 rounded-2xl" />
        <Skeleton className="ml-auto h-20 w-1/2 rounded-2xl" />
      </div>
    );
  }

  if (!isMember) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl items-center justify-center p-6">
        <Empty className="w-full border border-dashed border-border/70 bg-card/30">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Lock aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Members only</EmptyTitle>
            <EmptyDescription>
              Only members of {team.name} can view or send messages in this team chat.
            </EmptyDescription>
          </EmptyHeader>
          <Link
            href={`/team/${team.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Back to team
          </Link>
        </Empty>
      </main>
    );
  }

  const teamAvatarSrc = resolveTeamImage(team.imageUrl);

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-5xl flex-col border-x border-border/60">
      <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border/60 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/team/${team.id}`}
            aria-label="Back to team profile"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <ChevronLeft aria-hidden="true" />
          </Link>

          <Avatar className="size-10">
            {teamAvatarSrc && <AvatarImage src={teamAvatarSrc} alt={team.name} />}
            <AvatarFallback>{getInitials(team.name)}</AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold">{team.name} Chat</h1>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Users className="size-3" aria-hidden="true" />
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
              <span>·</span>
              <span>
                {chat.removedFromTeam
                  ? "Removed from team"
                  : chat.realtimeState === "connected"
                    ? "Live"
                    : chat.realtimeState === "connecting"
                      ? "Connecting…"
                      : chat.realtimeState === "error"
                        ? "Reconnecting…"
                        : "Offline"}
              </span>
            </p>
          </div>
        </div>
      </header>

      {chat.removedFromTeam && (
        <Alert variant="destructive" className="mx-4 mt-3">
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>You are no longer a member of this team.</span>
            <Link
              href={`/team/${team.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Back to team
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {chat.realtimeError && !chat.removedFromTeam && (
        <Alert variant="destructive" className="mx-4 mt-3">
          <AlertDescription>
            Realtime connection issue: {chat.realtimeError}
          </AlertDescription>
        </Alert>
      )}

      {chat.actionError && (
        <Alert variant="destructive" className="mx-4 mt-3">
          <AlertDescription>{chat.actionError}</AlertDescription>
        </Alert>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        {chat.messageState === "loading" ? (
          <div
            role="status"
            aria-label="Loading team messages"
            aria-busy="true"
            className="space-y-5 p-5"
          >
            <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
            <Skeleton className="h-16 w-2/3 rounded-2xl" />
            <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
          </div>
        ) : chat.messageState === "error" ? (
          <Empty className="flex-1 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <AlertCircle aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Messages couldn’t load</EmptyTitle>
              <EmptyDescription>
                {chat.messageError ?? "Check your connection and try again."}
              </EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" size="sm" onClick={() => void chat.loadMessages()}>
              Try again
            </Button>
          </Empty>
        ) : chat.messages.length === 0 ? (
          <Empty className="flex-1 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageCircle aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No team messages yet</EmptyTitle>
              <EmptyDescription>
                Start the conversation with your {team.name} teammates.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <MessageScrollerProvider autoScroll>
            <MessageScroller className="flex-1">
              <MessageScrollerViewport
                role="log"
                aria-label={`${team.name} chat messages`}
                aria-live="polite"
                preserveScrollOnPrepend
                className="px-4 sm:px-6"
              >
                <MessageScrollerContent className="gap-4 py-6">
                  {chat.hasOlder && (
                    <div className="flex justify-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={chat.loadingOlder}
                        onClick={() => void chat.loadOlderMessages()}
                      >
                        {chat.loadingOlder && (
                          <LoaderCircle className="animate-spin" aria-hidden="true" />
                        )}
                        Load older messages
                      </Button>
                    </div>
                  )}

                  {chat.olderError && (
                    <Alert variant="destructive">
                      <AlertDescription>{chat.olderError}</AlertDescription>
                    </Alert>
                  )}

                  <MessageGroup className="gap-4">
                    {chat.messages.map((message, index) => {
                      const isMine = message.senderId === user.id;
                      const senderName = isMine ? "You" : displayUserName(message.sender);
                      const date = new Date(message.createdAt).toDateString();
                      const previousDate =
                        index > 0
                          ? new Date(chat.messages[index - 1].createdAt).toDateString()
                          : null;
                      const showDateSeparator = date !== previousDate;
                      const canDelete =
                        !message.deletedAt &&
                        !message.sendState &&
                        (isMine || role === "admin");

                      return (
                        <Fragment key={message.id}>
                          {showDateSeparator && (
                            <div
                              className="flex items-center gap-3 pb-1 pt-1"
                              aria-label={formatDate(message.createdAt)}
                            >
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
                                      <AvatarImage
                                        src={message.sender.profile.imageUrl}
                                        alt=""
                                      />
                                    )}
                                    <AvatarFallback>
                                      {getInitials(senderName)}
                                    </AvatarFallback>
                                  </Avatar>
                                </MessageAvatar>
                              )}

                              <MessageContent className="max-w-[min(82%,34rem)] gap-1">
                                <MessageHeader className="gap-2">
                                  <span>{senderName}</span>
                                  <time
                                    dateTime={message.createdAt}
                                    className="font-normal"
                                  >
                                    {formatTime(message.createdAt)}
                                  </time>
                                  {canDelete && (
                                    <button
                                      type="button"
                                      aria-label="Delete message"
                                      disabled={chat.deletingMessageId === message.id}
                                      onClick={() => void chat.deleteMessage(message.id)}
                                      className="text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                                    >
                                      <Trash2 className="size-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </MessageHeader>

                                <Bubble
                                  align={isMine ? "end" : "start"}
                                  variant={isMine ? "default" : "muted"}
                                >
                                  <BubbleContent>
                                    {message.replyTo && (
                                      <p className="mb-1 border-s-2 border-current/30 ps-2 text-xs opacity-80">
                                        Replying to:{" "}
                                        {message.replyTo.content ?? "Deleted message"}
                                      </p>
                                    )}
                                    {message.content ?? (
                                      <span className="italic opacity-75">
                                        This message was deleted
                                      </span>
                                    )}
                                  </BubbleContent>
                                </Bubble>

                                {message.sendState === "pending" && (
                                  <span
                                    role="status"
                                    className="text-end text-[11px] text-muted-foreground"
                                  >
                                    Sending…
                                  </span>
                                )}
                                {message.sendState === "failed" && (
                                  <span
                                    role="alert"
                                    className="text-end text-[11px] text-destructive"
                                  >
                                    Not sent
                                  </span>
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
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void chat.sendMessage();
        }}
        className="border-t border-border/60 p-3 sm:p-4"
      >
        {chat.sendError && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>{chat.sendError} Your draft is preserved.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={chat.sending || chat.removedFromTeam}
                onClick={() => void chat.sendMessage()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <InputGroup className="min-h-20">
          <InputGroupTextarea
            aria-label="Write a team message"
            placeholder={`Message ${team.name}…`}
            value={chat.draft}
            maxLength={5000}
            rows={2}
            disabled={chat.sending || chat.removedFromTeam}
            aria-describedby="team-chat-composer-count"
            onKeyDown={handleComposerKeyDown}
            onChange={(event) => chat.updateDraft(event.currentTarget.value)}
          />
          <InputGroupAddon
            align="block-end"
            className="justify-between border-t border-border/60"
          >
            <InputGroupText id="team-chat-composer-count">
              {chat.draft.length}/5000
            </InputGroupText>
            <InputGroupButton
              type="submit"
              size="icon-sm"
              aria-label="Send team message"
              disabled={
                chat.sending ||
                chat.removedFromTeam ||
                !chat.draft.trim() ||
                chat.draft.trim().length > 5000
              }
            >
              {chat.sending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Send aria-hidden="true" />
              )}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <p className="mt-2 px-1 text-[11px] text-muted-foreground">
          Enter to send · Shift+Enter for a new line
        </p>
      </form>
    </main>
  );
}
