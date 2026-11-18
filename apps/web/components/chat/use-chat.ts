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

  const loadMessages = useCallback(async (conversationId: string, signal?: AbortSignal) => {
    setMessageState("loading");
    setMessageError(null);
    setReadError(null);

    try {
      const page = await getChatMessages(conversationId, null, signal);
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;
      setMessages(page.messages);
      setNextMessageCursor(page.nextCursor);
      setHasOlderMessages(page.hasMore);
      setMessageState("ready");

      const lastMessage = page.messages.at(-1);
      void markChatConversationRead(conversationId, lastMessage?.id, signal)
        .then(() => {
          if (signal?.aborted || activeConversationRef.current !== conversationId) return;
          setConversations((current) => current.map((conversation) =>
            conversation.conversationId === conversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation,
          ));
        })
        .catch((error: unknown) => {
          if (!signal?.aborted && activeConversationRef.current === conversationId) {
            setReadError(getErrorMessage(error));
          }
        });
    } catch (error) {
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;
      setMessageError(getErrorMessage(error));
      setMessageState("error");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadConversations({ signal: controller.signal });
    return () => controller.abort();
  }, [loadConversations]);

  useEffect(() => {
    olderRequestId.current += 1;
    setLoadingOlder(false);

    if (!activeConversationId) {
      setMessages([]);
      setMessageState("idle");
      setMessageError(null);
      setReadError(null);
      return;
    }

    const controller = new AbortController();
    setMessages([]);
    setOlderError(null);
    setNextMessageCursor(null);
    setHasOlderMessages(false);
    void loadMessages(activeConversationId, controller.signal);
    return () => controller.abort();
  }, [activeConversationId, loadMessages]);

  const selectedConversation = conversations.find(
    (conversation) => conversation.conversationId === activeConversationId,
  );
  const threadParticipant = selectedConversation?.participant ?? selectedFriend;

  function selectConversation(conversation: ChatConversation) {
    if (sending) return;
    setSelectedFriend(conversation.participant);
    setMessages([]);
    setMessageState("loading");
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
    setActiveConversationId(conversation.conversationId);
  }

  function closeConversation() {
    if (sending) return;
    setActiveConversationId(null);
    setSelectedFriend(null);
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
  }

  async function startConversation(friendship: Friendship) {
    const conversation = await createDirectConversation(friendship.friend.id);
    setSelectedFriend(friendship.friend);
    setMessages([]);
    setMessageState("loading");
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
    setActiveConversationId(conversation.id);
    void loadConversations({ quiet: true });
  }

  async function loadOlderMessages() {
    if (!activeConversationId || !nextMessageCursor || loadingOlder) return;
    const requestId = ++olderRequestId.current;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const page = await getChatMessages(activeConversationId, nextMessageCursor);
      if (
        activeConversationRef.current !== activeConversationId ||
        requestId !== olderRequestId.current
      ) return;
      setMessages((current) => {
        const existingIds = new Set(current.map((message) => message.id));
        return [
          ...page.messages.filter((message) => !existingIds.has(message.id)),
          ...current,
        ];
      });
      setNextMessageCursor(page.nextCursor);
      setHasOlderMessages(page.hasMore);
    } catch (error) {
      if (
        activeConversationRef.current === activeConversationId &&
        requestId === olderRequestId.current
      ) {
        setOlderError(getErrorMessage(error));
      }
    } finally {
      if (requestId === olderRequestId.current) setLoadingOlder(false);
    }
  }

  async function sendMessage() {
    if (!activeConversationId || sending) return;
    const content = draft.trim();
    if (!content || content.length > 5000) return;

    const conversationId = activeConversationId;
    if (clientMessageId.current && retryContent.current !== content) {
      clientMessageId.current = null;
    }
    const requestId = clientMessageId.current ?? crypto.randomUUID();
    clientMessageId.current = requestId;
    retryContent.current = content;
    setSending(true);
    setSendError(null);

    try {
      const message = await sendChatMessage(conversationId, content, requestId);
      if (activeConversationRef.current === conversationId) {
        setMessages((current) => current.some((existing) => existing.id === message.id)
          ? current
          : [...current, message]);
        setDraft("");
        clientMessageId.current = null;
        retryContent.current = null;
      }
      setConversations((current) => current.map((conversation) =>
        conversation.conversationId === conversationId
          ? {
              ...conversation,
              lastMessageAt: message.createdAt,
              updatedAt: message.updatedAt,
              lastMessage: {
                id: message.id,
                content: message.content,
                type: message.type,
                createdAt: message.createdAt,
                senderId: message.senderId,
                sender: { id: message.sender.id, username: message.sender.username },
              },
            }
          : conversation,
      ));
      void loadConversations({ quiet: true });
    } catch (error) {
      setSendError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  function updateDraft(value: string) {
    if (clientMessageId.current && value.trim() !== retryContent.current) {
      clientMessageId.current = null;
      retryContent.current = null;
    }
    setDraft(value);
  }

  return {
    conversations,
    listState,
    listError,
    refreshError,
    nextConversationCursor,
    hasMoreConversations,
    loadingMoreConversations,
    activeConversationId,
    threadParticipant,
    messages,
    messageState,
    messageError,
    readError,
    hasOlderMessages,
    loadingOlder,
    olderError,
    draft,
    sendError,
    sending,
    loadConversations,
    loadMessages,
    selectConversation,
    closeConversation,
    startConversation,
    loadOlderMessages,
    sendMessage,
    updateDraft,
  };
}
