"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ConversationList } from "./conversation-list";
import { ConversationPanel } from "./conversation-panel";
import { NewChatSheet } from "./new-chat-sheet";
import { useChat } from "./use-chat";

export function ChatShell({
  conversationState = "loading",
}: {
  conversationState?: "loading" | "error" | "ready";
}) {
  const { user } = useCurrentUser();
  const chat = useChat(conversationState, user?.id ?? null);
  const [newChatOpen, setNewChatOpen] = useState(false);

  return (
    <>
      <main className="flex h-[calc(100dvh-4rem)] min-h-0 min-w-0 flex-none overflow-hidden">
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

        <ConversationPanel
          activeConversationId={chat.activeConversationId}
          threadParticipant={chat.threadParticipant}
          currentUserId={user?.id ?? null}
          sending={chat.sending}
          isParticipantOnline={chat.isParticipantOnline}
          realtimeError={chat.realtimeError}
          readError={chat.readError}
          messageState={chat.messageState}
          messageError={chat.messageError}
          messages={chat.messages}
          hasOlderMessages={chat.hasOlderMessages}
          loadingOlder={chat.loadingOlder}
          olderError={chat.olderError}
          peerReadMessageId={chat.peerReadMessageId}
          draft={chat.draft}
          sendError={chat.sendError}
          onClose={chat.closeConversation}
          onLoadOlder={() => void chat.loadOlderMessages()}
          onRetryMessages={() => {
            if (chat.activeConversationId) {
              void chat.loadMessages(chat.activeConversationId);
            }
          }}
          onSend={() => void chat.sendMessage()}
          onUpdateDraft={chat.updateDraft}
        />
      </main>

      <NewChatSheet
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onStartConversation={chat.startConversation}
      />
    </>
  );
}
