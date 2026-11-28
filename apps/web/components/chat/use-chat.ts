"use client";

import { useCallback, useRef, useState } from "react";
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

export function useChat(
  initialConversationState: ConversationListState = "loading",
  userId: string | null = null,
) {
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<FriendUser | null>(null);
  const activeConversationRef = useRef<string | null>(null);
  activeConversationRef.current = activeConversationId;

  const {
    markConversationUnreadZero,
    applyIncomingMessage,
    applySentMessage,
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

  const onReconnect = useCallback((conversationId: string | null) => {
    void loadConversations({ quiet: true });
    void refreshUnreadSummary();
    if (conversationId) void loadMessages(conversationId);
  }, [loadConversations, loadMessages, refreshUnreadSummary]);

  const realtime = useChatRealtime({
    userId,
    conversationId: activeConversationId,
    onMessageCreated,
    onConversationRead: applyPeerRead,
    onReconnect,
  });

  const selectedConversation = conversationState.conversations.find(
    (conversation) => conversation.conversationId === activeConversationId,
  );
  const threadParticipant = selectedConversation?.participant ?? selectedFriend;
  const isParticipantOnline = Boolean(
    realtime.realtimeState === "connected" &&
      threadParticipant?.id &&
      realtime.onlineUserIds.has(threadParticipant.id),
  );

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
    const conversation = await createDirectConversation(friendship.friend.id);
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
