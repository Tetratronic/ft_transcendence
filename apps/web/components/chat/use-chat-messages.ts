"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  getChatMessages,
  markChatConversationRead,
  type ChatDisplayMessage,
  type ChatMessage,
  type ChatReadState,
} from "@/lib/chat-api";
import { mergeMessages, prependOlderMessages, upsertMessage } from "./chat-state";
import { getErrorMessage, type MessageState } from "./chat-utils";

export function useChatMessages({
  activeConversationId,
  activeConversationRef,
  userId,
  onConversationMarkedRead,
}: {
  activeConversationId: string | null;
  activeConversationRef: RefObject<string | null>;
  userId: string | null;
  onConversationMarkedRead: (conversationId: string) => void;
}) {
  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [messageState, setMessageState] = useState<MessageState>("idle");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [peerReadMessageId, setPeerReadMessageId] = useState<string | null>(null);
  const seenMessageIds = useRef(new Set<string>());
  const olderRequestId = useRef(0);

  const hasSeenMessage = useCallback((messageId: string) => {
    return seenMessageIds.current.has(messageId);
  }, []);

  const markMessageSeen = useCallback((messageId: string) => {
    seenMessageIds.current.add(messageId);
  }, []);

  const markConversationRead = useCallback((
    conversationId: string,
    lastReadMessageId?: string,
    signal?: AbortSignal,
  ) => {
    void markChatConversationRead(conversationId, lastReadMessageId, signal)
      .then(() => {
        if (signal?.aborted || activeConversationRef.current !== conversationId) return;
        setReadError(null);
        onConversationMarkedRead(conversationId);
      })
      .catch((error: unknown) => {
        if (!signal?.aborted && activeConversationRef.current === conversationId) {
          setReadError(getErrorMessage(error));
        }
      });
  }, [activeConversationRef, onConversationMarkedRead]);

  const loadMessages = useCallback(async (conversationId: string, signal?: AbortSignal) => {
    setMessageState("loading");
    setMessageError(null);
    setReadError(null);

    try {
      const page = await getChatMessages(conversationId, null, signal);
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;

      page.messages.forEach((message) => seenMessageIds.current.add(message.id));
      setMessages((current) => mergeMessages(current, page.messages));
      setNextMessageCursor(page.nextCursor);
      setHasOlderMessages(page.hasMore);
      setMessageState("ready");

      const lastMessage = page.messages.at(-1);
      markConversationRead(conversationId, lastMessage?.id, signal);
    } catch (error) {
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;
      setMessageError(getErrorMessage(error));
      setMessageState("error");
    }
  }, [activeConversationRef, markConversationRead]);

  const loadOlderMessages = useCallback(async () => {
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

      page.messages.forEach((message) => seenMessageIds.current.add(message.id));
      setMessages((current) => prependOlderMessages(current, page.messages));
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
  }, [activeConversationId, activeConversationRef, loadingOlder, nextMessageCursor]);

  const receiveActiveMessage = useCallback((message: ChatMessage) => {
    setMessages((current) => upsertMessage(current, message));
    if (message.senderId !== userId) {
      markConversationRead(message.conversationId, message.id);
    }
  }, [markConversationRead, userId]);

  const applyPeerRead = useCallback((state: ChatReadState & { userId: string }) => {
    if (
      state.conversationId === activeConversationRef.current &&
      state.userId !== userId
    ) {
      setPeerReadMessageId(state.readMessageId);
    }
  }, [activeConversationRef, userId]);

  const prepareThreadSwitch = useCallback((loading: boolean) => {
    setPeerReadMessageId(null);
    if (loading) {
      setMessages([]);
      setMessageState("loading");
    }
  }, []);

  useEffect(() => {
    olderRequestId.current += 1;
    setLoadingOlder(false);
    setPeerReadMessageId(null);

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

  return {
    messages,
    messageState,
    messageError,
    readError,
    hasOlderMessages,
    loadingOlder,
    olderError,
    peerReadMessageId,
    setMessages,
    hasSeenMessage,
    markMessageSeen,
    loadMessages,
    loadOlderMessages,
    receiveActiveMessage,
    applyPeerRead,
    prepareThreadSwitch,
  };
}
