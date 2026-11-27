import { io, type Socket } from "socket.io-client";
import { API_URL } from "@/lib/api";
import type { ChatMessage, ChatReadState } from "@/lib/chat-api";

export type ChatServerEvents = {
  "chat.connected": (payload: { userId: string }) => void;
  "conversation.joined": (payload: { conversationId: string }) => void;
  "conversation.left": (payload: { conversationId: string }) => void;
  "message.created": (message: ChatMessage) => void;
  "conversation.read": (payload: ChatReadState & { userId: string }) => void;
  "presence.snapshot": (payload: { onlineUserIds: string[] }) => void;
  "presence.updated": (payload: { userId: string; online: boolean }) => void;
  exception: (payload: unknown) => void;
};

export type ChatClientEvents = {
  "conversation.join": (payload: { conversationId: string }) => void;
  "conversation.leave": (payload: { conversationId: string }) => void;
};

export type ChatSocket = Socket<ChatServerEvents, ChatClientEvents>;

export function createChatSocket(): ChatSocket {
  const apiOrigin = new URL(API_URL, window.location.origin).origin;
  return io(apiOrigin, {
    path: "/socket.io/",
    withCredentials: true,
    autoConnect: false,
  }) as ChatSocket;
}
