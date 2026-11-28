"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, ChatReadState } from "@/lib/chat-api";
import { useRealtime } from "@/components/realtime-provider";

export type RealtimeState = "connecting" | "connected" | "disconnected" | "error";

function getSocketErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "The realtime chat connection is unavailable.";
}

export function useChatRealtime({
  conversationId,
  onMessageCreated,
  onConversationRead,
  refreshChat,
}: {
  conversationId: string | null;
  onMessageCreated: (message: ChatMessage) => void;
  onConversationRead: (state: ChatReadState & { userId: string }) => void;
  refreshChat: (conversationId: string | null) => void;
}) {
  const [realtimeState, setRealtimeState] = useState<RealtimeState>("disconnected");
  const [realtimeError, setRealtimeError] = useState<string | null>(null);
  const { socket } = useRealtime();
  const joinedConversationRef = useRef<string | null>(null);
  const activeConversationRef = useRef(conversationId);
  const callbacksRef = useRef({ onMessageCreated, onConversationRead, refreshChat });
  const hasConnectedRef = useRef(false);
  activeConversationRef.current = conversationId;
  callbacksRef.current = { onMessageCreated, onConversationRead, refreshChat };

  useEffect(() => {
    if (!socket) {
      setRealtimeState("disconnected");
      setRealtimeError(null);
      return;
    }

    setRealtimeState("connecting");

    const onConnect = () => {
      setRealtimeState("connected");
      setRealtimeError(null);

      const currentConversationId = activeConversationRef.current;
      if (currentConversationId) {
        socket.emit("conversation.join", { conversationId: currentConversationId });
        joinedConversationRef.current = currentConversationId;
      }

      if (hasConnectedRef.current) {
        callbacksRef.current.refreshChat(currentConversationId);
      }
      hasConnectedRef.current = true;
    };

    const onDisconnect = () => {
      joinedConversationRef.current = null;
      setRealtimeState("disconnected");
    };

    const onConnectError = (error: Error) => {
      setRealtimeState("error");
      setRealtimeError(getSocketErrorMessage(error));
    };

    const onSocketException = (error: unknown) => {
      setRealtimeError(getSocketErrorMessage(error));
    };

    const onMessageCreated = (message: ChatMessage) => {
      callbacksRef.current.onMessageCreated(message);
    };

    const onConversationRead = (state: ChatReadState & { userId: string }) => {
      callbacksRef.current.onConversationRead(state);
    };

    // A new message can belong to a conversation this tab hasn't joined.
    const onInboxChange = (href?: string) => {
      if (href === "/chat") callbacksRef.current.refreshChat(null);
    };

    socket.on("notifications.changed", onInboxChange);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("exception", onSocketException);
    socket.on("message.created", onMessageCreated);
    socket.on("conversation.read", onConversationRead);
    if (socket.connected) onConnect();

    return () => {
      socket.off("notifications.changed", onInboxChange);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("exception", onSocketException);
      socket.off("message.created", onMessageCreated);
      socket.off("conversation.read", onConversationRead);
      if (socket.connected && joinedConversationRef.current) {
        socket.emit("conversation.leave", { conversationId: joinedConversationRef.current });
      }
      joinedConversationRef.current = null;
      hasConnectedRef.current = false;
    };
  }, [socket]);

  useEffect(() => {
    if (!socket?.connected) return;

    const previousConversationId = joinedConversationRef.current;
    if (previousConversationId && previousConversationId !== conversationId) {
      socket.emit("conversation.leave", { conversationId: previousConversationId });
      joinedConversationRef.current = null;
    }

    if (conversationId && joinedConversationRef.current !== conversationId) {
      socket.emit("conversation.join", { conversationId });
      joinedConversationRef.current = conversationId;
    }
  }, [socket, conversationId]);

  return { realtimeState, realtimeError };
}
