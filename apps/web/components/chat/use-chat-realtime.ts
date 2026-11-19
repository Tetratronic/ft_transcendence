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
  const socketRef = useRef<ChatSocket | null>(null);
  const joinedConversationRef = useRef<string | null>(null);
  const activeConversationRef = useRef(conversationId);
  const callbacksRef = useRef({ onMessageCreated, onConversationRead, onReconnect });
  const hasConnectedRef = useRef(false);
  activeConversationRef.current = conversationId;
  callbacksRef.current = { onMessageCreated, onConversationRead, onReconnect };


  return { realtimeState, realtimeError };
}
