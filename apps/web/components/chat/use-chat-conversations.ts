"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getChatUnreadSummary,
  listChatConversations,
  type ChatConversation,
  type ChatMessage,
  type ChatUnreadSummary,
} from "@/lib/chat-api";
import {
  applyUnreadSummary,
  clearConversationUnread,
  incrementUnreadSummary,
  mergeConversations,
  updateConversationLastMessage,
} from "./chat-state";
import { getErrorMessage, type ConversationListState } from "./chat-utils";

export type LoadConversationsOptions = {
  cursor?: string | null;
  append?: boolean;
  quiet?: boolean;
  signal?: AbortSignal;
};

export function useChatConversations(
  initialConversationState: ConversationListState = "loading",
) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [listState, setListState] = useState<ConversationListState>(initialConversationState);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [nextConversationCursor, setNextConversationCursor] = useState<string | null>(null);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMoreConversations, setLoadingMoreConversations] = useState(false);
  const [unreadSummary, setUnreadSummary] = useState<ChatUnreadSummary>({
    totalUnread: 0,
    conversations: [],
  });
  const conversationRequestId = useRef(0);

  const loadConversations = useCallback(async (options?: LoadConversationsOptions) => {
    const requestId = ++conversationRequestId.current;
    const append = options?.append ?? false;
    if (append) setLoadingMoreConversations(true);
    else if (!options?.quiet) setListState("loading");

    try {
      const page = await listChatConversations(options?.cursor, options?.signal);
      if (options?.signal?.aborted || requestId !== conversationRequestId.current) return;

      setConversations((current) => mergeConversations(current, page.conversations, append));
      setNextConversationCursor(page.nextCursor);
      setHasMoreConversations(page.hasMore);
      setListError(null);
      setRefreshError(null);
      setListState("ready");
    } catch (error) {
      if (options?.signal?.aborted || requestId !== conversationRequestId.current) return;
      const message = getErrorMessage(error);
      if (append) setRefreshError(message);
      else if (options?.quiet) {
        setRefreshError(message);
        setListError(message);
        setListState((current) => (current === "loading" ? "error" : current));
      } else {
        setListError(message);
        setListState("error");
      }
    } finally {
      if (requestId === conversationRequestId.current) {
        setLoadingMoreConversations(false);
      }
    }
  }, []);

  const refreshUnreadSummary = useCallback(async (signal?: AbortSignal) => {
    try {
      const summary = await getChatUnreadSummary(signal);
      if (signal?.aborted) return;
      setUnreadSummary(summary);
      setConversations((current) => applyUnreadSummary(current, summary));
    } catch (error) {
      if (!signal?.aborted) {
        setRefreshError(getErrorMessage(error));
      }
    }
  }, []);

  const markConversationUnreadZero = useCallback((conversationId: string) => {
    setConversations((current) => clearConversationUnread(current, conversationId));
    void refreshUnreadSummary();
  }, [refreshUnreadSummary]);

  const applyIncomingMessage = useCallback((
    message: ChatMessage,
    activeConversationId: string | null,
    userId: string | null,
  ) => {
    setConversations((current) =>
      updateConversationLastMessage(current, message, {
        activeConversationId,
        userId,
        updateUnread: true,
        sort: true,
      }),
    );

    if (activeConversationId !== message.conversationId && message.senderId !== userId) {
      setUnreadSummary((current) => incrementUnreadSummary(current, message.conversationId));
      void loadConversations({ quiet: true });
    }
  }, [loadConversations]);

  const applySentMessage = useCallback((message: ChatMessage) => {
    setConversations((current) =>
      updateConversationLastMessage(current, message, { sort: true }),
    );
    void loadConversations({ quiet: true });
  }, [loadConversations]);

  const updateParticipantPresence = useCallback((userId: string, isOnline: boolean) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.participant?.id === userId
          ? {
              ...conversation,
              participant: { ...conversation.participant, isOnline },
            }
          : conversation,
      ),
    );
  }, []);

  useEffect(() => {
    const refreshForVisibleTab = () => {
      if (document.visibilityState === "visible") {
        void loadConversations({ quiet: true });
        void refreshUnreadSummary();
      }
    };

    window.addEventListener("focus", refreshForVisibleTab);
    document.addEventListener("visibilitychange", refreshForVisibleTab);
    return () => {
      window.removeEventListener("focus", refreshForVisibleTab);
      document.removeEventListener("visibilitychange", refreshForVisibleTab);
    };
  }, [loadConversations, refreshUnreadSummary]);

  useEffect(() => {
    const controller = new AbortController();
    void loadConversations({ signal: controller.signal });
    void refreshUnreadSummary(controller.signal);
    return () => controller.abort();
  }, [loadConversations, refreshUnreadSummary]);

  return {
    conversations,
    listState,
    listError,
    refreshError,
    nextConversationCursor,
    hasMoreConversations,
    loadingMoreConversations,
    unreadSummary,
    loadConversations,
    refreshUnreadSummary,
    markConversationUnreadZero,
    applyIncomingMessage,
    applySentMessage,
    updateParticipantPresence,
  };
}
