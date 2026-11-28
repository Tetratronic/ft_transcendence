"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime } from "@/components/realtime-provider";
import { withMutationToast } from "@/lib/mutation-notifications";
import type { Friendship, FriendUser } from "@/app/(community)/friends/types";
import {
  createDirectConversation,
  type ChatConversation,
  type ChatMessage,
} from "@/lib/chat-api";
import type { ConversationListState } from "./chat-utils";
import { useChatComposer } from "./use-chat-composer";
import { useChatConversations } from "./use-chat-conversations";
import { useChatMessages } from "./use-chat-messages";
import { useChatRealtime } from "./use-chat-realtime";

type ChatFriendUser = FriendUser & { isOnline?: boolean };

export function useChat(
  initialConversationState: ConversationListState = "loading",
  userId: string | null = null,
) {
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<ChatFriendUser | null>(null);
  const { socket } = useRealtime();
  const activeConversationRef = useRef<string | null>(null);
  activeConversationRef.current = activeConversationId;

  const {
    markConversationUnreadZero,
    applyIncomingMessage,
    applySentMessage,
    updateParticipantPresence,
    ...conversationState
  } = useChatConversations(initialConversationState);

  const {
    setMessages,
    hasSeenMessage,
    markMessageSeen,
    receiveActiveMessage,
    applyPeerRead,
    prepareThreadSwitch,
    ...threadState
  } = useChatMessages({
    activeConversationId,
    activeConversationRef,
    userId,
    onConversationMarkedRead: markConversationUnreadZero,
  });

  const { resetComposer, ...composerState } = useChatComposer({
    activeConversationId,
    activeConversationRef,
    userId,
    setMessages,
    markMessageSeen,
    onMessageSent: applySentMessage,
  });

  const onMessageCreated = useCallback((message: ChatMessage) => {
    if (hasSeenMessage(message.id)) return;
    markMessageSeen(message.id);
    applyIncomingMessage(message, activeConversationRef.current, userId); // Update conversation list and thread state

    // If the message is for the currently active conversation, update the thread state to include the new message
    if (activeConversationRef.current === message.conversationId) {
      receiveActiveMessage(message);
    }
  }, [applyIncomingMessage, hasSeenMessage, markMessageSeen, receiveActiveMessage, userId]);

  const { loadConversations, refreshUnreadSummary } = conversationState;
  const { loadMessages } = threadState;

  const refreshChat = useCallback((conversationId: string | null) => {
    void loadConversations({ quiet: true });
    void refreshUnreadSummary();
    if (conversationId) void loadMessages(conversationId);
  }, [loadConversations, loadMessages, refreshUnreadSummary]);

  const realtime = useChatRealtime({
    conversationId: activeConversationId,
    onMessageCreated,
    onConversationRead: applyPeerRead,
    refreshChat,
  });

  useEffect(() => {
    if (!socket) return;

    const onPresenceChanged = ({ userId: onlineUserId, isOnline }: { userId: string; isOnline: boolean }) => {
      updateParticipantPresence(onlineUserId, isOnline);
      setSelectedFriend((current) =>
        current?.id === onlineUserId ? { ...current, isOnline } : current,
      );
    };

    socket.on("friends.presence.changed", onPresenceChanged);
    return () => {
      socket.off("friends.presence.changed", onPresenceChanged);
    };
  }, [socket, updateParticipantPresence]);

  const selectedConversation = conversationState.conversations.find(
    (conversation) => conversation.conversationId === activeConversationId,
  );
  const threadParticipant = selectedConversation?.participant ?? selectedFriend;
  const isParticipantOnline = Boolean(threadParticipant?.isOnline);

  function selectConversation(conversation: ChatConversation) {
    if (composerState.sending || activeConversationId === conversation.conversationId) return;
    setSelectedFriend(conversation.participant);
    prepareThreadSwitch(true);
    resetComposer();
    setActiveConversationId(conversation.conversationId);
  }

  function closeConversation() {
    if (composerState.sending) return;
    setActiveConversationId(null);
    setSelectedFriend(null);
    prepareThreadSwitch(false);
    resetComposer();
  }

  async function startConversation(friendship: Friendship) {
    const conversation = await withMutationToast(
      createDirectConversation(friendship.friend.id),
      `Conversation with @${friendship.friend.username} opened.`,
    );
    setSelectedFriend(friendship.friend);
    prepareThreadSwitch(true);
    resetComposer();
    setActiveConversationId(conversation.id);
    void loadConversations({ quiet: true });
  }

  return {
    ...conversationState,
    ...threadState,
    ...composerState,
    ...realtime,
    activeConversationId,
    threadParticipant,
    isParticipantOnline,
    selectConversation,
    closeConversation,
    startConversation,
  };
}
