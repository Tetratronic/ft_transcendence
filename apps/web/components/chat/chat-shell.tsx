"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { Friendship } from "@/app/(community)/friends/types";
import { useRealtime } from "@/components/realtime-provider";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { createDirectConversation, listChatConversations, type ChatConversation } from "@/lib/chat-api";
import { withMutationToast } from "@/lib/mutation-notifications";
import { getErrorMessage } from "./chat-utils";
import { ConversationList } from "./conversation-list";
import { ConversationThread } from "./conversation-thread";
import { NewChatSheet } from "./new-chat-sheet";

export function ChatShell() {
  const { socket, user } = useRealtime();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const refreshConversations = useCallback(async () => {
    try {
      const page = await listChatConversations();
      setConversations(page.conversations);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    listChatConversations(controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setConversations(page.conversations);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Refresh inbox on chat notifications/reconnect and keep online dots up to date.
  useEffect(() => {
    if (!socket) return;

    let connectedOnce = false;
    const handleConnect = () => {
      if (connectedOnce) void refreshConversations();
      connectedOnce = true;
    };

    const handleInboxChange = (href?: string) => {
      if (href === "/chat") void refreshConversations();
    };

    const handlePresence = ({
      userId,
      isOnline,
    }: {
      userId: string;
      isOnline: boolean;
    }) => {
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.canSendMessage && conversation.participant?.id === userId
            ? { ...conversation, participant: { ...conversation.participant, isOnline } }
            : conversation,
        ),
      );
    };

    if (socket.connected) connectedOnce = true;
    socket.on("connect", handleConnect);
    socket.on("notifications.changed", handleInboxChange);
    socket.on("friends.presence.changed", handlePresence);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("notifications.changed", handleInboxChange);
      socket.off("friends.presence.changed", handlePresence);
    };
  }, [socket, refreshConversations]);

  async function startConversation(friendship: Friendship) {
    const created = await withMutationToast(
      createDirectConversation(friendship.friend.id),
      `Conversation with @${friendship.friend.username} opened.`,
    );
    await refreshConversations();
    setActiveConversationId(created.id);
  }

  function retryConversations() {
    setLoading(true);
    setError(null);
    void refreshConversations();
  }

  const activeConversation =
    conversations.find((c) => c.conversationId === activeConversationId) ?? null;
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <>
      <main className="flex h-[calc(100dvh-4rem)] min-h-0 min-w-0 flex-none overflow-hidden">
        <section
          aria-label="Conversations"
          className={`min-h-0 w-full min-w-0 flex-col border-r border-border/60 md:flex md:w-80 md:shrink-0 ${
            activeConversationId ? "hidden" : "flex"
          }`}
        >
          <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border/60 px-4 sm:px-5">
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight">Messages</h1>
              <p className="text-xs text-muted-foreground">
                {totalUnread > 0 ? `${totalUnread} unread` : "Direct conversations"}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setNewChatOpen(true)}>
              New chat
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ConversationList
              conversations={conversations}
              loading={loading}
              error={error}
              selectedId={activeConversationId}
              onSelect={(conversation) => setActiveConversationId(conversation.conversationId)}
              onRetry={retryConversations}
            />
          </div>
        </section>

        {activeConversationId ? (
          <ConversationThread
            key={activeConversationId}
            conversationId={activeConversationId}
            participant={activeConversation?.participant ?? null}
            canSendMessage={activeConversation?.canSendMessage ?? false}
            disabledReason={activeConversation?.disabledReason ?? null}
            currentUserId={user?.id ?? null}
            onBack={() => setActiveConversationId(null)}
            onActivity={refreshConversations}
          />
        ) : (
          <section
            aria-label="Selected conversation"
            className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex"
          >
            <Empty className="m-4 w-auto flex-1 border border-dashed border-border/70 bg-card/30">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MessageCircle aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Select a conversation</EmptyTitle>
                <EmptyDescription>
                  Choose a direct conversation from your inbox to see messages here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </section>
        )}
      </main>

      <NewChatSheet
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onStartConversation={startConversation}
      />
    </>
  );
}
