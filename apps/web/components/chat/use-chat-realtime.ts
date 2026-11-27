"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, ChatReadState } from "@/lib/chat-api";
import { createChatSocket, type ChatSocket } from "@/lib/chat-socket";

export type RealtimeState = "online" | "offline";

function isBrowserOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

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
  userId,
  conversationId,
  onMessageCreated,
  onConversationRead,
  onReconnect,
}: {
  userId: string | null;
  conversationId: string | null;
  onMessageCreated: (message: ChatMessage) => void;
  onConversationRead: (state: ChatReadState & { userId: string }) => void;
  onReconnect: (conversationId: string | null) => void;
}) {
  const [realtimeState, setRealtimeState] = useState<RealtimeState>("offline");
  const [realtimeError, setRealtimeError] = useState<string | null>(null);
  const socketRef = useRef<ChatSocket | null>(null);
  const joinedConversationRef = useRef<string | null>(null);
  const activeConversationRef = useRef(conversationId);
  const callbacksRef = useRef({ onMessageCreated, onConversationRead, onReconnect });
  const hasConnectedRef = useRef(false);
  activeConversationRef.current = conversationId;
  callbacksRef.current = { onMessageCreated, onConversationRead, onReconnect };

  useEffect(() => {
    if (!userId) {
      setRealtimeState("offline");
      setRealtimeError(null);
      return;
    }

    const socket = createChatSocket();
    socketRef.current = socket;

    const onConnect = () => {
      setRealtimeState("online");
      setRealtimeError(null);

      const currentConversationId = activeConversationRef.current;
      if (currentConversationId) {
        socket.emit("conversation.join", { conversationId: currentConversationId });
        joinedConversationRef.current = currentConversationId;
      }

      if (hasConnectedRef.current) {
        callbacksRef.current.onReconnect(currentConversationId);
      }
      hasConnectedRef.current = true;
    };

    const onDisconnect = () => {
      joinedConversationRef.current = null;
      setRealtimeState("offline");
      if (!isBrowserOnline()) {
        setRealtimeError(null);
      }
    };

    const onConnectError = (error: Error) => {
      setRealtimeState("offline");
      setRealtimeError(isBrowserOnline() ? getSocketErrorMessage(error) : null);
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

    const onBrowserOffline = () => {
      joinedConversationRef.current = null;
      setRealtimeState("offline");
      setRealtimeError(null);
      if (socket.connected || socket.active) {
        socket.disconnect();
      }
    };

    const onBrowserOnline = () => {
      if (socket.connected) {
        setRealtimeState("online");
        return;
      }
      setRealtimeError(null);
      socket.connect();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("exception", onSocketException);
    socket.on("message.created", onMessageCreated);
    socket.on("conversation.read", onConversationRead);
    window.addEventListener("offline", onBrowserOffline);
    window.addEventListener("online", onBrowserOnline);

    if (isBrowserOnline()) {
      setRealtimeError(null);
      socket.connect();
    } else {
      setRealtimeState("offline");
      setRealtimeError(null);
    }

    return () => {
      window.removeEventListener("offline", onBrowserOffline);
      window.removeEventListener("online", onBrowserOnline);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("exception", onSocketException);
      socket.off("message.created", onMessageCreated);
      socket.off("conversation.read", onConversationRead);
      socket.disconnect();
      socketRef.current = null;
      joinedConversationRef.current = null;
      hasConnectedRef.current = false;
    };
  }, [userId]);

  useEffect(() => {
    const socket = socketRef.current;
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
  }, [conversationId]);

  return { realtimeState, realtimeError };
}
