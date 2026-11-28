"use client";

import { useCallback, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import {
  sendChatMessage,
  type ChatDisplayMessage,
  type ChatMessage,
} from "@/lib/chat-api";
import {
  markOptimisticMessageFailed,
  upsertMessage,
  upsertOptimisticMessage,
} from "./chat-state";
import { getErrorMessage } from "./chat-utils";

export function useChatComposer({
  activeConversationId,
  activeConversationRef,
  userId,
  setMessages,
  markMessageSeen,
  onMessageSent,
}: {
  activeConversationId: string | null;
  activeConversationRef: RefObject<string | null>;
  userId: string | null;
  setMessages: Dispatch<SetStateAction<ChatDisplayMessage[]>>;
  markMessageSeen: (messageId: string) => void;
  onMessageSent: (message: ChatMessage) => void;
}) {
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const clientMessageId = useRef<string | null>(null);
  const retryContent = useRef<string | null>(null);

  const resetComposer = useCallback(() => {
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
  }, []);

  const updateDraft = useCallback((value: string) => {
    if (clientMessageId.current && value.trim() !== retryContent.current) {
      clientMessageId.current = null;
      retryContent.current = null;
    }
    setDraft(value);
  }, []);

  const sendMessage = useCallback(async () => {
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

    if (activeConversationRef.current === conversationId) {
      setMessages((current) =>
        upsertOptimisticMessage(current, conversationId, content, requestId, userId),
      );
    }

    try {
      const message = await sendChatMessage(conversationId, content, requestId);
      markMessageSeen(message.id);
      if (activeConversationRef.current === conversationId) {
        setMessages((current) => upsertMessage(current, message, requestId));
        setDraft((current) => (current.trim() === content ? "" : current));
        clientMessageId.current = null;
        retryContent.current = null;
      }
      onMessageSent(message);
    } catch (error) {
      setSendError(getErrorMessage(error));
      if (activeConversationRef.current === conversationId) {
        clientMessageId.current = requestId;
        retryContent.current = content;
        setDraft((current) => (current.trim() === "" ? content : current));
      }
      setMessages((current) => markOptimisticMessageFailed(current, requestId));
    } finally {
      setSending(false);
    }
  }, [
    activeConversationId,
    activeConversationRef,
    draft,
    markMessageSeen,
    onMessageSent,
    sending,
    setMessages,
    userId,
  ]);

  return {
    draft,
    sendError,
    sending,
    sendMessage,
    updateDraft,
    resetComposer,
  };
}
