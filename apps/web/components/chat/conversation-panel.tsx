"use client";

import { useRef } from "react";
import { ArrowLeft, LoaderCircle, MessageCircle, Send } from "lucide-react";
import type { ChatDisplayMessage, ChatUser } from "@/lib/chat-api";
import type { FriendUser } from "@/app/(community)/friends/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import { initials, userName, type MessageState } from "./chat-utils";
import { MessageHistory } from "./message-history";

export function ConversationPanel({
  activeConversationId,
  threadParticipant,
  currentUserId,
  sending,
  isParticipantOnline,
  realtimeError,
  readError,
  messageState,
  messageError,
  messages,
  hasOlderMessages,
  loadingOlder,
  olderError,
  peerReadMessageId,
  draft,
  sendError,
  onClose,
  onLoadOlder,
  onRetryMessages,
  onSend,
  onUpdateDraft,
}: {
  activeConversationId: string | null;
  threadParticipant: ChatUser | FriendUser | null;
  currentUserId: string | null;
  sending: boolean;
  isParticipantOnline: boolean;
  realtimeError: string | null;
  readError: string | null;
  messageState: MessageState;
  messageError: string | null;
  messages: ChatDisplayMessage[];
  hasOlderMessages: boolean;
  loadingOlder: boolean;
  olderError: string | null;
  peerReadMessageId: string | null;
  draft: string;
  sendError: string | null;
  onClose: () => void;
  onLoadOlder: () => void;
  onRetryMessages: () => void;
  onSend: () => void;
  onUpdateDraft: (value: string) => void;
}) {
  const threadTitle = userName(threadParticipant);
  const isOnline = isParticipantOnline;
  const composerRef = useRef<HTMLTextAreaElement>(null);

  return (
    <section
      aria-label={activeConversationId
        ? `Conversation with ${threadTitle}`
        : "Selected conversation"}
      className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${
        activeConversationId ? "flex" : "hidden md:flex"
      }`}
    >
      {activeConversationId ? (
        <>
          <header className="flex min-h-16 items-center gap-3 border-b border-border/60 px-4 sm:px-5">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Back to conversations"
              disabled={sending}
              onClick={onClose}
            >
              <ArrowLeft aria-hidden="true" />
            </Button>
            <Avatar className="size-10">
              {threadParticipant?.profile?.imageUrl && (
                <AvatarImage src={threadParticipant.profile.imageUrl} alt="" />
              )}
              <AvatarFallback>{initials(threadTitle)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">{threadTitle}</h2>
              <p
                role="status"
                aria-live="polite"
                className={`flex items-center gap-1.5 text-xs ${
                  isOnline ? "text-emerald-400" : "text-muted-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${
                    isOnline ? "bg-emerald-500" : "bg-muted-foreground/60"
                  }`}
                />
                <span>{isOnline ? "Online" : "Offline"}</span>
              </p>
            </div>
          </header>

          {realtimeError && (
            <Alert variant="destructive" className="mx-4 mt-3">
              <AlertDescription>
                Realtime connection issue: {realtimeError}
              </AlertDescription>
            </Alert>
          )}
          {readError && (
            <Alert variant="destructive" className="mx-4 mt-3">
              <AlertDescription>{readError}</AlertDescription>
            </Alert>
          )}
          <div className="flex min-h-0 flex-1 flex-col">
            <MessageHistory
              state={messageState}
              error={messageError}
              messages={messages}
              currentUserId={currentUserId}
              hasMore={hasOlderMessages}
              loadingOlder={loadingOlder}
              olderError={olderError}
              peerReadMessageId={peerReadMessageId}
              onLoadOlder={onLoadOlder}
              onRetry={onRetryMessages}
            />
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (sending || !draft.trim() || draft.trim().length > 5000) return;
              onSend();
              onUpdateDraft("");
              composerRef.current?.focus();
            }}
            className="border-t border-border/60 px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3 sm:pb-3.5"
          >
            {sendError && (
              <Alert variant="destructive" className="mb-3">
                <AlertDescription className="flex items-center justify-between gap-3">
                  <span>{sendError} Your draft is preserved.</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={sending}
                    onClick={onSend}
                  >
                    Retry
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            <InputGroup className="min-h-20">
              <InputGroupTextarea
                aria-label="Write a message"
                placeholder="Write a message…"
                value={draft}
                ref={composerRef}
                maxLength={5000}
                rows={2}
                aria-describedby="chat-composer-count"
                onChange={(event) => onUpdateDraft(event.currentTarget.value)}
              />
              <InputGroupAddon align="block-end" className="justify-between border-t border-border/60">
                <InputGroupText id="chat-composer-count">
                  {draft.length}/5000
                </InputGroupText>
                <InputGroupButton
                  type="submit"
                  size="icon-sm"
                  aria-label="Send message"
                  disabled={sending || !draft.trim() || draft.trim().length > 5000}
                >
                  {sending
                    ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                    : <Send aria-hidden="true" />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <p className="mt-2 px-1 text-[11px] text-muted-foreground">
              Enter to send · Shift+Enter for a new line
            </p>
          </form>
        </>
      ) : (
        <Empty className="m-4 w-auto flex-1 border border-dashed border-border/70 bg-card/30">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageCircle aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Select a conversation</EmptyTitle>
            <EmptyDescription>
              Choose a direct conversation from your inbox to see messages here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}
