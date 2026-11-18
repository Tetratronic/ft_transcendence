"use client";

import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, LoaderCircle, MessageCircle, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import { useCurrentUser } from "@/hooks/use-current-user";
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
  const { user } = useCurrentUser();
  const chat = useChat(conversationState);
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
              <p className="text-xs text-muted-foreground">Direct conversations</p>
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


      </main>

      <NewChatSheet
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onStartConversation={chat.startConversation}
      />
    </>
  );
}
