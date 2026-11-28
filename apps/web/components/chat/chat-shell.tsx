"use client";

import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, LoaderCircle, MessageCircle, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import { useRealtime } from "@/components/realtime-provider";
import { initials, userName } from "./chat-utils";
import { ConversationList } from "./conversation-list";
import { MessageHistory } from "./message-history";
import { NewChatSheet } from "./new-chat-sheet";
import { useChat } from "./use-chat";

export function ChatShell({
  conversationState = "loading",
}: {
  conversationState?: "loading" | "error" | "ready";
}) {
  const { user } = useRealtime();
  const chat = useChat(conversationState, user?.id ?? null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const threadTitle = userName(chat.threadParticipant);

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <>
      <main className="flex min-h-[calc(100dvh-4rem)] min-w-0 flex-1">
        <section
          aria-label="Conversations"
          className={`min-h-0 w-full min-w-0 flex-col border-r border-border/60 md:flex md:w-80 md:shrink-0 ${
            chat.activeConversationId ? "hidden" : "flex"
          }`}
        >
          <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border/60 px-4 sm:px-5">
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight">Messages</h1>
              <p className="text-xs text-muted-foreground">
                {chat.unreadSummary.totalUnread > 0
                  ? `${chat.unreadSummary.totalUnread} unread`
                  : "Direct conversations"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={chat.sending}
              onClick={() => setNewChatOpen(true)}
            >
              New chat
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ConversationList
              state={chat.listState}
              conversations={chat.conversations}
              selectedId={chat.activeConversationId}
              nextCursor={chat.nextConversationCursor}
              hasMore={chat.hasMoreConversations}
              loadingMore={chat.loadingMoreConversations}
              isSending={chat.sending}
              error={chat.listError}
              refreshError={chat.refreshError}
              onSelect={chat.selectConversation}
              onRetry={() => void chat.loadConversations()}
              onLoadMore={() => void chat.loadConversations({
                cursor: chat.nextConversationCursor,
                append: true,
              })}
            />
          </div>
        </section>

        <section
          aria-label={chat.activeConversationId
            ? `Conversation with ${threadTitle}`
            : "Selected conversation"}
          className={`min-h-0 min-w-0 flex-1 flex-col ${
            chat.activeConversationId ? "flex" : "hidden md:flex"
          }`}
        >
          {chat.activeConversationId ? (
            <>
              <header className="flex min-h-16 items-center gap-3 border-b border-border/60 px-4 sm:px-5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Back to conversations"
                  disabled={chat.sending}
                  onClick={chat.closeConversation}
                >
                  <ArrowLeft aria-hidden="true" />
                </Button>
                <Avatar className="size-10">
                  {chat.threadParticipant?.profile?.imageUrl && (
                    <AvatarImage src={chat.threadParticipant.profile.imageUrl} alt="" />
                  )}
                  <AvatarFallback>{initials(threadTitle)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold">{threadTitle}</h2>
                  {chat.threadParticipant && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${chat.threadParticipant.isOnline ? "bg-emerald-500" : "bg-muted-foreground/50"}`}
                      />
                      {chat.threadParticipant.isOnline ? "Online" : "Offline"}
                    </p>
                  )}
                </div>
              </header>

              {chat.realtimeError && (
                <Alert variant="destructive" className="mx-4 mt-3">
                  <AlertDescription>
                    Realtime connection issue: {chat.realtimeError}
                  </AlertDescription>
                </Alert>
              )}
              {chat.readError && (
                <Alert variant="destructive" className="mx-4 mt-3">
                  <AlertDescription>{chat.readError}</AlertDescription>
                </Alert>
              )}
              <div className="flex min-h-0 flex-1 flex-col">
                <MessageHistory
                  state={chat.messageState}
                  error={chat.messageError}
                  messages={chat.messages}
                  currentUserId={user?.id ?? null}
                  hasMore={chat.hasOlderMessages}
                  loadingOlder={chat.loadingOlder}
                  olderError={chat.olderError}
                  peerReadMessageId={chat.peerReadMessageId}
                  onLoadOlder={() => void chat.loadOlderMessages()}
                  onRetry={() => {
                    if (chat.activeConversationId) {
                      void chat.loadMessages(chat.activeConversationId);
                    }
                  }}
                />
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
                        disabled={chat.sending}
                        onClick={() => void chat.sendMessage()}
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
                    value={chat.draft}
                    maxLength={5000}
                    rows={2}
                    disabled={chat.sending}
                    aria-describedby="chat-composer-count"
                    onKeyDown={handleComposerKeyDown}
                    onChange={(event) => chat.updateDraft(event.currentTarget.value)}
                  />
                  <InputGroupAddon align="block-end" className="justify-between border-t border-border/60">
                    <InputGroupText id="chat-composer-count">
                      {chat.draft.length}/5000
                    </InputGroupText>
                    <InputGroupButton
                      type="submit"
                      size="icon-sm"
                      aria-label="Send message"
                      disabled={chat.sending || !chat.draft.trim() || chat.draft.trim().length > 5000}
                    >
                      {chat.sending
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
            <Empty className="m-4 flex-1 border border-dashed border-border/70 bg-card/30">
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
      </main>

      <NewChatSheet
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onStartConversation={chat.startConversation}
      />
    </>
  );
}
