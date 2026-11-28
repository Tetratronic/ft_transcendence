"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, ChatReadState } from "@/lib/chat-api";
import { createChatSocket, type ChatSocket } from "@/lib/chat-socket";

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
  const [realtimeState, setRealtimeState] = useState<RealtimeState>("disconnected");
  const [realtimeError, setRealtimeError] = useState<string | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(() => new Set());
  const socketRef = useRef<ChatSocket | null>(null);
  const joinedConversationRef = useRef<string | null>(null);
  const activeConversationRef = useRef(conversationId);
  const callbacksRef = useRef({ onMessageCreated, onConversationRead, onReconnect });
  const hasConnectedRef = useRef(false);
  activeConversationRef.current = conversationId;
  callbacksRef.current = { onMessageCreated, onConversationRead, onReconnect };

  // sign in and sign out
  useEffect(() => {
    if (!userId) {
      setRealtimeState("disconnected");
      setRealtimeError(null);
      setOnlineUserIds(new Set());
      return;
    }

    const socket = createChatSocket();
    socketRef.current = socket;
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
        callbacksRef.current.onReconnect(currentConversationId);
      }
      hasConnectedRef.current = true;
    };

    const onDisconnect = () => {
      joinedConversationRef.current = null;
      setRealtimeState("disconnected");
      setOnlineUserIds(new Set());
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

    const onPresenceSnapshot = (payload: { onlineUserIds: string[] }) => {
      setOnlineUserIds(new Set(payload.onlineUserIds));
    };

    const onPresenceUpdated = (payload: { userId: string; online: boolean }) => {
      setOnlineUserIds((current) => {
        const next = new Set(current);
        if (payload.online) next.add(payload.userId);
        else next.delete(payload.userId);
        return next;
      });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("exception", onSocketException);
    socket.on("message.created", onMessageCreated);
    socket.on("conversation.read", onConversationRead);
    socket.on("presence.snapshot", onPresenceSnapshot);
    socket.on("presence.updated", onPresenceUpdated);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("exception", onSocketException);
      socket.off("message.created", onMessageCreated);
      socket.off("conversation.read", onConversationRead);
      socket.off("presence.snapshot", onPresenceSnapshot);
      socket.off("presence.updated", onPresenceUpdated);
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

  return { realtimeState, realtimeError, onlineUserIds };
}
