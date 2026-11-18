"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Friendship, FriendUser } from "@/app/(community)/friends/types";
import { createDirectConversation, getChatMessages, listChatConversations, markChatConversationRead, sendChatMessage, type ChatConversation, type ChatMessage } from "@/lib/chat-api";
import { getErrorMessage, type ConversationListState, type MessageState } from "./chat-utils";

export function useChat(initialConversationState: ConversationListState = "loading") {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [listState, setListState] = useState<ConversationListState>(initialConversationState);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [nextConversationCursor, setNextConversationCursor] = useState<string | null>(null);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMoreConversations, setLoadingMoreConversations] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<FriendUser | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageState, setMessageState] = useState<MessageState>("idle");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const conversationRequestId = useRef(0);
  const olderRequestId = useRef(0);
  const clientMessageId = useRef<string | null>(null);
  const retryContent = useRef<string | null>(null);
  const activeConversationRef = useRef<string | null>(null);
  activeConversationRef.current = activeConversationId;

  const loadConversations = useCallback(async (options?: {
    cursor?: string | null;
    append?: boolean;
    quiet?: boolean;
    signal?: AbortSignal;
  }) => {
    const requestId = ++conversationRequestId.current;
    const append = options?.append ?? false;
    if (append) setLoadingMoreConversations(true);
    else if (!options?.quiet) setListState("loading");

    try {
      const page = await listChatConversations(options?.cursor, options?.signal);
      if (options?.signal?.aborted || requestId !== conversationRequestId.current) return;

      setConversations((current) => {
        if (!append) return page.conversations;
        const existingIds = new Set(current.map((conversation) => conversation.conversationId));
        return [
          ...current,
          ...page.conversations.filter((conversation) => !existingIds.has(conversation.conversationId)),
        ];
      });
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
        setListState((current) => current === "loading" ? "error" : current);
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

}
