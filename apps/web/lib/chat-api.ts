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
  participant: (ChatUser & { isOnline: boolean }) | null;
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

export type ChatDisplayMessage = ChatMessage & {
  sendState?: "pending" | "failed";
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

export type ChatUnreadConversation = {
  conversationId: string;
  unreadCount: number;
};

export type ChatUnreadSummary = {
  totalUnread: number;
  conversations: ChatUnreadConversation[];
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

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  return response.json() as Promise<T>;
}

function listQuery(limit: number, cursor?: string | null) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return params.toString();
}

export function listChatConversations(
  cursor?: string | null,
  signal?: AbortSignal,
): Promise<ChatConversationPage> {
  return requestJson(`/chat/conversations?${listQuery(30, cursor)}`, { signal });
}

export function createDirectConversation(
  otherUserId: string,
): Promise<{ id: string }> {
  return requestJson("/chat/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ otherUserId }),
  });
}

export function getChatMessages(
  conversationId: string,
  cursor?: string | null,
  signal?: AbortSignal,
): Promise<ChatMessagePage> {
  return requestJson(
    `/chat/conversations/${encodeURIComponent(conversationId)}/messages?${listQuery(30, cursor)}`,
    { signal },
  );
}

export function sendChatMessage(
  conversationId: string,
  content: string,
  clientMessageId: string,
  signal?: AbortSignal,
): Promise<ChatMessage> {
  return requestJson(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, clientMessageId }),
    signal,
  });
}

export function markChatConversationRead(
  conversationId: string,
  lastReadMessageId?: string,
  signal?: AbortSignal,
): Promise<ChatReadState> {
  return requestJson(`/chat/conversations/${encodeURIComponent(conversationId)}/read`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      lastReadMessageId ? { lastReadMessageId } : {},
    ),
    signal,
  });
}

export function getChatUnreadSummary(
  signal?: AbortSignal,
): Promise<ChatUnreadSummary> {
  return requestJson("/chat/unread-count", { signal });
}
