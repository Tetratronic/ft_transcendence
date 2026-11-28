import type {
  ChatConversation,
  ChatDisplayMessage,
  ChatMessage,
  ChatMessagePreview,
  ChatUnreadSummary,
} from "@/lib/chat-api";

export function toMessagePreview(message: ChatMessage): ChatMessagePreview {
  return {
    id: message.id,
    content: message.content,
    type: message.type,
    createdAt: message.createdAt,
    senderId: message.senderId,
    sender: { id: message.sender.id, username: message.sender.username },
  };
}

export function mergeConversations(
  current: ChatConversation[],
  incoming: ChatConversation[],
  append: boolean,
): ChatConversation[] {
  if (!append) return incoming;
  const existingIds = new Set(current.map((conversation) => conversation.conversationId));
  return [
    ...current,
    ...incoming.filter((conversation) => !existingIds.has(conversation.conversationId)),
  ];
}

export function applyUnreadSummary(
  conversations: ChatConversation[],
  summary: ChatUnreadSummary,
): ChatConversation[] {
  const unreadByConversation = new Map(
    summary.conversations.map((item) => [item.conversationId, item.unreadCount]),
  );
  return conversations.map((conversation) => ({
    ...conversation,
    unreadCount: unreadByConversation.get(conversation.conversationId) ?? 0,
  }));
}

export function clearConversationUnread(
  conversations: ChatConversation[],
  conversationId: string,
): ChatConversation[] {
  return conversations.map((conversation) =>
    conversation.conversationId === conversationId
      ? { ...conversation, unreadCount: 0 }
      : conversation,
  );
}

export function updateConversationLastMessage(
  conversations: ChatConversation[],
  message: ChatMessage,
  options?: {
    activeConversationId?: string | null;
    userId?: string | null;
    updateUnread?: boolean;
    sort?: boolean;
  },
): ChatConversation[] {
  const updated = conversations.map((conversation) => {
    if (conversation.conversationId !== message.conversationId) return conversation;
    const unreadCount = options?.updateUnread
      ? options.activeConversationId === message.conversationId
        ? 0
        : message.senderId === options.userId
          ? conversation.unreadCount
          : conversation.unreadCount + 1
      : conversation.unreadCount;

    return {
      ...conversation,
      lastMessageAt: message.createdAt,
      updatedAt: message.updatedAt,
      unreadCount,
      lastMessage: toMessagePreview(message),
    };
  });

  if (!options?.sort) return updated;

  return updated.sort((a, b) => {
    if (!a.lastMessageAt && !b.lastMessageAt) return 0;
    if (!a.lastMessageAt) return 1;
    if (!b.lastMessageAt) return -1;
    return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
  });
}

export function incrementUnreadSummary(
  current: ChatUnreadSummary,
  conversationId: string,
): ChatUnreadSummary {
  const exists = current.conversations.some((item) => item.conversationId === conversationId);
  return {
    totalUnread: current.totalUnread + 1,
    conversations: exists
      ? current.conversations.map((item) =>
          item.conversationId === conversationId
            ? { ...item, unreadCount: item.unreadCount + 1 }
            : item,
        )
      : [...current.conversations, { conversationId, unreadCount: 1 }],
  };
}

export function mergeMessages(
  current: ChatDisplayMessage[],
  incoming: ChatMessage[],
): ChatDisplayMessage[] {
  const messagesById = new Map(
    [...incoming, ...current].map((message) => [message.id, message]),
  );
  return [...messagesById.values()].sort((a, b) => {
    const createdAtDifference =
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return createdAtDifference || a.id.localeCompare(b.id);
  });
}

export function prependOlderMessages(
  current: ChatDisplayMessage[],
  older: ChatMessage[],
): ChatDisplayMessage[] {
  const existingIds = new Set(current.map((message) => message.id));
  return [...older.filter((message) => !existingIds.has(message.id)), ...current];
}

export function upsertMessage(
  current: ChatDisplayMessage[],
  message: ChatMessage,
  matchClientMessageId: string | null = message.clientMessageId,
): ChatDisplayMessage[] {
  const matchingIndex = current.findIndex(
    (existing) =>
      existing.id === message.id ||
      (Boolean(matchClientMessageId) && existing.clientMessageId === matchClientMessageId),
  );
  if (matchingIndex < 0) return [...current, message];

  return current.map((existing, index) =>
    index === matchingIndex ? { ...message, sendState: undefined } : existing,
  );
}

export function upsertOptimisticMessage(
  current: ChatDisplayMessage[],
  conversationId: string,
  content: string,
  requestId: string,
  userId: string | null,
): ChatDisplayMessage[] {
  if (current.some((message) => message.clientMessageId === requestId)) {
    return current.map((message) =>
      message.clientMessageId === requestId
        ? { ...message, content, sendState: "pending" }
        : message,
    );
  }

  const now = new Date().toISOString();
  const optimisticMessage: ChatDisplayMessage = {
    id: `optimistic:${requestId}`,
    conversationId,
    senderId: userId ?? "",
    content,
    type: "TEXT",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    replyToMessageId: null,
    clientMessageId: requestId,
    sender: {
      id: userId ?? "",
      username: "You",
      profile: null,
    },
    sendState: "pending",
  };

  return [...current, optimisticMessage];
}

export function markOptimisticMessageFailed(
  current: ChatDisplayMessage[],
  requestId: string,
): ChatDisplayMessage[] {
  return current.map((message) =>
    message.clientMessageId === requestId
      ? { ...message, sendState: "failed" }
      : message,
  );
}
