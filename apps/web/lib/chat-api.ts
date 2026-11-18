import { apiFetch } from "@/lib/api-client";

export type ChatUser = {
  id: string;
  username: string;
  profile: {
    name: string | null;
    imageUrl: string | null;
  } | null;
};

export type ChatMessagePreview = {
  id: string;
  content: string | null;
  type: "TEXT";
  createdAt: string;
  senderId: string;
  sender: Pick<ChatUser, "id" | "username">;
};

export type ChatConversation = {
  conversationId: string;
  type: "DIRECT";
  title: string | null;
  lastMessageAt: string | null;
  updatedAt: string;
  unreadCount: number;
  lastMessage: ChatMessagePreview | null;
  participant: ChatUser | null;
};

export type ChatConversationPage = {
  conversations: ChatConversation[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  type: "TEXT";
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  replyToMessageId: string | null;
  clientMessageId: string | null;
  sender: ChatUser;
  replyTo?: {
    id: string;
    content: string | null;
    senderId: string;
    deletedAt: string | null;
  } | null;
};

export type ChatMessagePage = {
  conversationId: string;
  messages: ChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type ChatReadState = {
  conversationId: string;
  readAt: string;
  readMessageId: string | null;
};

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "message" in body) {
      const message = body.message;
      if (typeof message === "string") return message;
      if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
        return message.join(", ");
      }
    }
  } catch {
    // Non-JSON errors use the status fallback.
  }

  return `Chat request failed (${response.status})`;
}
