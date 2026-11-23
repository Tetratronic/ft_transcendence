"use client";

import { withMutationToast } from "@/lib/mutation-notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime } from "@/components/realtime-provider";
import type { Friendship, FriendUser } from "@/app/(community)/friends/types";
import { createDirectConversation, getChatMessages, getChatUnreadSummary, listChatConversations, markChatConversationRead, sendChatMessage, type ChatConversation, type ChatDisplayMessage, type ChatMessage, type ChatReadState, type ChatUnreadSummary } from "@/lib/chat-api";
import { getErrorMessage, type ConversationListState, type MessageState } from "./chat-utils";
import { useChatRealtime } from "./use-chat-realtime";

type ChatFriendUser = FriendUser & { isOnline?: boolean };

export function useChat(
  initialConversationState: ConversationListState = "loading",
  userId: string | null = null,
) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [listState, setListState] = useState<ConversationListState>(initialConversationState);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [nextConversationCursor, setNextConversationCursor] = useState<string | null>(null);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMoreConversations, setLoadingMoreConversations] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<ChatFriendUser | null>(null);
  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [messageState, setMessageState] = useState<MessageState>("idle");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [peerReadMessageId, setPeerReadMessageId] = useState<string | null>(null);
  const [unreadSummary, setUnreadSummary] = useState<ChatUnreadSummary>({
    totalUnread: 0,
    conversations: [],
  });
  const { socket } = useRealtime();
  const seenMessageIds = useRef(new Set<string>());
  const conversationRequestId = useRef(0);
  const olderRequestId = useRef(0);
  const clientMessageId = useRef<string | null>(null);
  const retryContent = useRef<string | null>(null);
  const activeConversationRef = useRef<string | null>(null);
  activeConversationRef.current = activeConversationId;

  const loadConversations = useCallback(async (options?: {
    cursor?: string | null;
    append?: boolean;
    quiet?: boolean;
    signal?: AbortSignal;
  }) => {
    const requestId = ++conversationRequestId.current;
    const append = options?.append ?? false;
    if (append) setLoadingMoreConversations(true);
    else if (!options?.quiet) setListState("loading");

    try {
      const page = await listChatConversations(options?.cursor, options?.signal);
      if (options?.signal?.aborted || requestId !== conversationRequestId.current) return;

      setConversations((current) => {
        if (!append) return page.conversations;
        const existingIds = new Set(current.map((conversation) => conversation.conversationId));
        return [
          ...current,
          ...page.conversations.filter((conversation) => !existingIds.has(conversation.conversationId)),
        ];
      });
      setNextConversationCursor(page.nextCursor);
      setHasMoreConversations(page.hasMore);
      setListError(null);
      setRefreshError(null);
      setListState("ready");
    } catch (error) {
      if (options?.signal?.aborted || requestId !== conversationRequestId.current) return;
      const message = getErrorMessage(error);
      if (append) setRefreshError(message);
      else if (options?.quiet) {
        setRefreshError(message);
        setListError(message);
        setListState((current) => current === "loading" ? "error" : current);
      } else {
        setListError(message);
        setListState("error");
      }
    } finally {
      if (requestId === conversationRequestId.current) {
        setLoadingMoreConversations(false);
      }
    }
  }, []);

  const refreshUnreadSummary = useCallback(async (signal?: AbortSignal) => {
    try {
      const summary = await getChatUnreadSummary(signal);
      if (signal?.aborted) return;
      setUnreadSummary(summary);

      const unreadByConversation = new Map(
        summary.conversations.map((item) => [item.conversationId, item.unreadCount]),
      );
      setConversations((current) => current.map((conversation) =>
        unreadByConversation.has(conversation.conversationId)
          ? {
              ...conversation,
              unreadCount: unreadByConversation.get(conversation.conversationId) ?? 0,
            }
          : { ...conversation, unreadCount: 0 },
      ));
    } catch (error) {
      if (!signal?.aborted) {
        setRefreshError(getErrorMessage(error));
      }
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: string, signal?: AbortSignal) => {
    setMessageState("loading");
    setMessageError(null);
    setReadError(null);

    try {
      const page = await getChatMessages(conversationId, null, signal);
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;
      page.messages.forEach((message) => seenMessageIds.current.add(message.id));
      setMessages((current) => {
        const messagesById = new Map(
          [...page.messages, ...current].map((message) => [message.id, message]),
        );
        return [...messagesById.values()].sort((a, b) => {
          const createdAtDifference =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          return createdAtDifference || a.id.localeCompare(b.id);
        });
      });
      setNextMessageCursor(page.nextCursor);
      setHasOlderMessages(page.hasMore);
      setMessageState("ready");

      const lastMessage = page.messages.at(-1);
      void markChatConversationRead(conversationId, lastMessage?.id, signal)
        .then(() => {
          if (signal?.aborted || activeConversationRef.current !== conversationId) return;
          setConversations((current) => current.map((conversation) =>
            conversation.conversationId === conversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation,
          ));
          void refreshUnreadSummary();
        })
        .catch((error: unknown) => {
          if (!signal?.aborted && activeConversationRef.current === conversationId) {
            setReadError(getErrorMessage(error));
          }
        });
    } catch (error) {
      if (signal?.aborted || activeConversationRef.current !== conversationId) return;
      setMessageError(getErrorMessage(error));
      setMessageState("error");
    }
  }, [refreshUnreadSummary]);

  const onMessageCreated = useCallback((message: ChatMessage) => {
    if (seenMessageIds.current.has(message.id)) return;
    seenMessageIds.current.add(message.id);
    setConversations((current) => {
      const updated = current.map((conversation) =>
        conversation.conversationId === message.conversationId
          ? {
              ...conversation,
              lastMessageAt: message.createdAt,
              updatedAt: message.updatedAt,
              unreadCount: activeConversationRef.current === message.conversationId
                ? 0
                : message.senderId === userId
                  ? conversation.unreadCount
                  : conversation.unreadCount + 1,
              lastMessage: {
                id: message.id,
                content: message.content,
                type: message.type,
                createdAt: message.createdAt,
                senderId: message.senderId,
                sender: { id: message.sender.id, username: message.sender.username },
              },
            }
          : conversation,
      );
      return updated.sort((a, b) => {
        if (!a.lastMessageAt && !b.lastMessageAt) return 0;
        if (!a.lastMessageAt) return 1;
        if (!b.lastMessageAt) return -1;
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
      });
    });

    if (activeConversationRef.current !== message.conversationId) {
      if (message.senderId !== userId) {
        setUnreadSummary((current) => ({
          totalUnread: current.totalUnread + 1,
          conversations: current.conversations.some((item) =>
            item.conversationId === message.conversationId
          )
            ? current.conversations.map((item) =>
                item.conversationId === message.conversationId
                  ? { ...item, unreadCount: item.unreadCount + 1 }
                  : item,
              )
            : [
                ...current.conversations,
                { conversationId: message.conversationId, unreadCount: 1 },
              ],
        }));
        void loadConversations({ quiet: true });
      }
      return;
    }

    setMessages((current) => {
      const matchingIndex = current.findIndex((existing) =>
        existing.id === message.id ||
        (message.clientMessageId && existing.clientMessageId === message.clientMessageId),
      );
      if (matchingIndex >= 0) {
        return current.map((existing, index) =>
          index === matchingIndex ? { ...message, sendState: undefined } : existing,
        );
      }
      return [...current, message];
    });

    if (message.senderId !== userId) {
      void markChatConversationRead(message.conversationId, message.id)
        .then(() => {
          if (activeConversationRef.current !== message.conversationId) return;
          setConversations((current) => current.map((conversation) =>
            conversation.conversationId === message.conversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation,
          ));
          setReadError(null);
          void refreshUnreadSummary();
        })
        .catch((error: unknown) => {
          if (activeConversationRef.current === message.conversationId) {
            setReadError(getErrorMessage(error));
          }
        });
    }
  }, [loadConversations, refreshUnreadSummary, userId]);

  const onConversationRead = useCallback((state: ChatReadState & { userId: string }) => {
    if (
      state.conversationId === activeConversationRef.current &&
      state.userId !== userId
    ) {
      setPeerReadMessageId(state.readMessageId);
    }
  }, [userId]);

  const refreshChat = useCallback((conversationId: string | null) => {
    void loadConversations({ quiet: true });
    void refreshUnreadSummary();
    if (conversationId) void loadMessages(conversationId);
  }, [loadConversations, loadMessages, refreshUnreadSummary]);

  const { realtimeState, realtimeError } = useChatRealtime({
    conversationId: activeConversationId,
    onMessageCreated,
    onConversationRead,
    refreshChat,
  });

  useEffect(() => {
    if (!socket) return;

    const onPresenceChanged = ({ userId: onlineUserId, isOnline }: { userId: string; isOnline: boolean }) => {
      setConversations((current) => current.map((conversation) =>
        conversation.participant?.id === onlineUserId
          ? {
              ...conversation,
              participant: { ...conversation.participant, isOnline },
            }
          : conversation,
      ));
      setSelectedFriend((current) =>
        current?.id === onlineUserId ? { ...current, isOnline } : current,
      );
    };

    socket.on("friends.presence.changed", onPresenceChanged);
    return () => {
      socket.off("friends.presence.changed", onPresenceChanged);
    };
  }, [socket]);

  useEffect(() => {
    setPeerReadMessageId(null);
  }, [activeConversationId]);

  useEffect(() => {
    const refreshForVisibleTab = () => {
      if (document.visibilityState === "visible") {
        void loadConversations({ quiet: true });
        void refreshUnreadSummary();
      }
    };

    window.addEventListener("focus", refreshForVisibleTab);
    document.addEventListener("visibilitychange", refreshForVisibleTab);
    return () => {
      window.removeEventListener("focus", refreshForVisibleTab);
      document.removeEventListener("visibilitychange", refreshForVisibleTab);
    };
  }, [loadConversations, refreshUnreadSummary]);

  useEffect(() => {
    const controller = new AbortController();
    void loadConversations({ signal: controller.signal });
    void refreshUnreadSummary(controller.signal);
    return () => controller.abort();
  }, [loadConversations, refreshUnreadSummary]);

  useEffect(() => {
    olderRequestId.current += 1;
    setLoadingOlder(false);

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

  const selectedConversation = conversations.find(
    (conversation) => conversation.conversationId === activeConversationId,
  );
  const threadParticipant = selectedConversation?.participant ?? selectedFriend;

  function selectConversation(conversation: ChatConversation) {
    if (sending) return;
    setSelectedFriend(conversation.participant);
    setPeerReadMessageId(null);
    setMessages([]);
    setMessageState("loading");
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
    setActiveConversationId(conversation.conversationId);
  }

  function closeConversation() {
    if (sending) return;
    setActiveConversationId(null);
    setSelectedFriend(null);
    setPeerReadMessageId(null);
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
  }

  async function startConversation(friendship: Friendship) {
    const conversation = await withMutationToast(
      createDirectConversation(friendship.friend.id),
      `Conversation with @${friendship.friend.username} opened.`,
    );
    setSelectedFriend(friendship.friend);
    setPeerReadMessageId(null);
    setMessages([]);
    setMessageState("loading");
    setDraft("");
    setSendError(null);
    clientMessageId.current = null;
    retryContent.current = null;
    setActiveConversationId(conversation.id);
    void loadConversations({ quiet: true });
  }

  async function loadOlderMessages() {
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
      setMessages((current) => {
        const existingIds = new Set(current.map((message) => message.id));
        page.messages.forEach((message) => seenMessageIds.current.add(message.id));
        return [
          ...page.messages.filter((message) => !existingIds.has(message.id)),
          ...current,
        ];
      });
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
  }

  async function sendMessage() {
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
      setMessages((current) => {
        const existing = current.find((message) =>
          message.clientMessageId === requestId,
        );
        if (existing) {
          return current.map((message) =>
            message.clientMessageId === requestId
              ? { ...message, content, sendState: "pending" }
              : message,
          );
        }

        const optimisticMessage: ChatDisplayMessage = {
          id: `optimistic:${requestId}`,
          conversationId,
          senderId: userId ?? "",
          content,
          type: "TEXT",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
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
      });
    }

    try {
      const message = await withMutationToast(
        sendChatMessage(conversationId, content, requestId),
        "Message sent.",
      );
      seenMessageIds.current.add(message.id);
      if (activeConversationRef.current === conversationId) {
        setMessages((current) => {
          const optimisticIndex = current.findIndex((existing) =>
            existing.clientMessageId === requestId ||
            existing.id === message.id,
          );
          if (optimisticIndex >= 0) {
            return current.map((existing, index) =>
              index === optimisticIndex ? { ...message, sendState: undefined } : existing,
            );
          }
          return [...current, message];
        });
        setDraft("");
        clientMessageId.current = null;
        retryContent.current = null;
      }
      setConversations((current) => current.map((conversation) =>
        conversation.conversationId === conversationId
          ? {
              ...conversation,
              lastMessageAt: message.createdAt,
              updatedAt: message.updatedAt,
              lastMessage: {
                id: message.id,
                content: message.content,
                type: message.type,
                createdAt: message.createdAt,
                senderId: message.senderId,
                sender: { id: message.sender.id, username: message.sender.username },
              },
            }
          : conversation,
      ));
      void loadConversations({ quiet: true });
    } catch (error) {
      const sendFailure = getErrorMessage(error);
      setSendError(sendFailure);
      setMessages((current) => current.map((message) =>
        message.clientMessageId === requestId
          ? { ...message, sendState: "failed" }
          : message,
      ));
    } finally {
      setSending(false);
    }
  }

  function updateDraft(value: string) {
    if (clientMessageId.current && value.trim() !== retryContent.current) {
      clientMessageId.current = null;
      retryContent.current = null;
    }
    setDraft(value);
  }

  return {
    conversations,
    listState,
    listError,
    refreshError,
    nextConversationCursor,
    hasMoreConversations,
    loadingMoreConversations,
    activeConversationId,
    threadParticipant,
    messages,
    messageState,
    messageError,
    readError,
    hasOlderMessages,
    loadingOlder,
    olderError,
    draft,
    sendError,
    sending,
    realtimeState,
    realtimeError,
    peerReadMessageId,
    unreadSummary,
    refreshUnreadSummary,
    loadConversations,
    loadMessages,
    selectConversation,
    closeConversation,
    startConversation,
    loadOlderMessages,
    sendMessage,
    updateDraft,
  };
}
