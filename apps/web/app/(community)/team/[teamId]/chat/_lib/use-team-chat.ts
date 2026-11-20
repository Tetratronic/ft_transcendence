"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteTeamChatMessage,
  getTeamChatMessages,
  sendTeamChatMessage,
  type TeamChatDeletedPayload,
  type TeamChatDisplayMessage,
  type TeamChatMessage,
} from "@/lib/team-chat-api";
import { createTeamChatSocket, type TeamChatSocket } from "@/lib/team-chat-socket";

export type TeamChatMessageState = "loading" | "error" | "ready";
export type TeamChatRealtimeState = "connecting" | "connected" | "disconnected" | "error";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function sortMessages(messages: TeamChatDisplayMessage[]): TeamChatDisplayMessage[] {
  return [...messages].sort((a, b) => {
    const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return diff || a.id.localeCompare(b.id);
  });
}

export function useTeamChat({
  teamId,
  userId,
  enabled,
}: {
  teamId: string;
  userId: string | null;
  enabled: boolean;
}) {
  const [messages, setMessages] = useState<TeamChatDisplayMessage[]>([]);
  const [messageState, setMessageState] = useState<TeamChatMessageState>("loading");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [realtimeState, setRealtimeState] = useState<TeamChatRealtimeState>("connecting");
  const [realtimeError, setRealtimeError] = useState<string | null>(null);
  const [removedFromTeam, setRemovedFromTeam] = useState(false);

  const socketRef = useRef<TeamChatSocket | null>(null);
  const hasConnectedRef = useRef(false);
  const clientMessageIdRef = useRef<string | null>(null);
  const retryContentRef = useRef<string | null>(null);

  const applyLatestPage = useCallback(
    (page: Awaited<ReturnType<typeof getTeamChatMessages>>, reset = false) => {
      setMessages((current) => {
        const pending = reset
          ? []
          : current.filter((m) => m.sendState !== undefined);
        const byId = new Map(
          [...page.messages, ...pending].map((m) => [m.id, m]),
        );
        return sortMessages([...byId.values()]);
      });
      setNextCursor(page.nextCursor);
      setHasOlder(page.hasMore);
      setOlderError(null);
      setMessageError(null);
      setMessageState("ready");
    },
    [],
  );

  const loadMessages = useCallback(async () => {
    if (!enabled) return;
    setMessageState("loading");
    setMessageError(null);
    try {
      const page = await getTeamChatMessages(teamId, null);
      applyLatestPage(page, false);
    } catch (error) {
      setMessageError(getErrorMessage(error));
      setMessageState("error");
    }
  }, [applyLatestPage, enabled, teamId]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    getTeamChatMessages(teamId, null, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) {
          applyLatestPage(page, true);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMessageError(getErrorMessage(error));
          setMessageState("error");
        }
      });

    return () => controller.abort();
  }, [applyLatestPage, enabled, teamId]);

  useEffect(() => {
    if (!enabled || !userId || removedFromTeam) {
      return;
    }

    const socket = createTeamChatSocket();
    socketRef.current = socket;

    const onConnect = () => {
      setRealtimeState("connected");
      setRealtimeError(null);
      socket.emit("team-chat.join", { teamId });

      if (hasConnectedRef.current) {
        void getTeamChatMessages(teamId, null)
          .then((page) => applyLatestPage(page, false))
          .catch(() => undefined);
      }
      hasConnectedRef.current = true;
    };

    const onDisconnect = () => {
      setRealtimeState("disconnected");
    };

    const onConnectError = (error: Error) => {
      setRealtimeState("error");
      setRealtimeError(getErrorMessage(error));
    };

    const onException = (error: unknown) => {
      setRealtimeError(getErrorMessage(error));
    };

    const onMessageCreated = (incoming: TeamChatMessage) => {
      if (incoming.teamId !== teamId) return;
      setMessages((current) => {
        const index = current.findIndex(
          (item) =>
            item.id === incoming.id ||
            (incoming.clientMessageId && item.clientMessageId === incoming.clientMessageId),
        );
        if (index >= 0) {
          return current.map((item, i) =>
            i === index ? { ...incoming, sendState: undefined } : item,
          );
        }
        return sortMessages([...current, incoming]);
      });
    };

    const onMessageDeleted = (payload: TeamChatDeletedPayload) => {
      if (payload.teamId !== teamId) return;
      setMessages((current) =>
        current.map((item) =>
          item.id === payload.messageId
            ? { ...item, content: null, deletedAt: payload.deletedAt }
            : item,
        ),
      );
    };

    const onMemberRemoved = (payload: { teamId: string }) => {
      if (payload.teamId !== teamId) return;
      setRemovedFromTeam(true);
      setRealtimeState("disconnected");
      socket.disconnect();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("exception", onException);
    socket.on("team-chat.message.created", onMessageCreated);
    socket.on("team-chat.message.deleted", onMessageDeleted);
    socket.on("team-chat.member.removed", onMemberRemoved);
    socket.connect();

    return () => {
      if (socket.connected) {
        socket.emit("team-chat.leave", { teamId });
      }
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("exception", onException);
      socket.off("team-chat.message.created", onMessageCreated);
      socket.off("team-chat.message.deleted", onMessageDeleted);
      socket.off("team-chat.member.removed", onMemberRemoved);
      socket.disconnect();
      socketRef.current = null;
      hasConnectedRef.current = false;
    };
  }, [applyLatestPage, enabled, removedFromTeam, teamId, userId]);

  async function loadOlderMessages() {
    if (!nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const page = await getTeamChatMessages(teamId, nextCursor);
      setMessages((current) => {
        const existingIds = new Set(current.map((m) => m.id));
        return [
          ...page.messages.filter((m) => !existingIds.has(m.id)),
          ...current,
        ];
      });
      setNextCursor(page.nextCursor);
      setHasOlder(page.hasMore);
    } catch (error) {
      setOlderError(getErrorMessage(error));
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendMessage() {
    if (sending || removedFromTeam) return;
    const content = draft.trim();
    if (!content || content.length > 5000) return;

    if (clientMessageIdRef.current && retryContentRef.current !== content) {
      clientMessageIdRef.current = null;
    }
    const requestId = clientMessageIdRef.current ?? crypto.randomUUID();
    clientMessageIdRef.current = requestId;
    retryContentRef.current = content;

    setSending(true);
    setSendError(null);

    setMessages((current) => {
      const existing = current.find((m) => m.clientMessageId === requestId);
      if (existing) {
        return current.map((m) =>
          m.clientMessageId === requestId ? { ...m, content, sendState: "pending" } : m,
        );
      }

      const optimistic: TeamChatDisplayMessage = {
        id: `optimistic:${requestId}`,
        teamId,
        senderId: userId ?? "",
        content,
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
        replyTo: null,
        sendState: "pending",
      };
      return [...current, optimistic];
    });

    try {
      const saved = await sendTeamChatMessage(teamId, content, requestId);
      setMessages((current) => {
        const index = current.findIndex(
          (m) => m.id === saved.id || m.clientMessageId === requestId,
        );
        if (index >= 0) {
          return current.map((m, i) =>
            i === index ? { ...saved, sendState: undefined } : m,
          );
        }
        return sortMessages([...current, saved]);
      });
      setDraft("");
      clientMessageIdRef.current = null;
      retryContentRef.current = null;
    } catch (error) {
      setSendError(getErrorMessage(error));
      setMessages((current) =>
        current.map((m) =>
          m.clientMessageId === requestId ? { ...m, sendState: "failed" } : m,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(messageId: string) {
    if (deletingMessageId || removedFromTeam) return;
    setDeletingMessageId(messageId);
    setActionError(null);
    try {
      const result = await deleteTeamChatMessage(teamId, messageId);
      setMessages((current) =>
        current.map((m) =>
          m.id === result.messageId
            ? { ...m, content: null, deletedAt: result.deletedAt }
            : m,
        ),
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDeletingMessageId(null);
    }
  }

  function updateDraft(value: string) {
    if (clientMessageIdRef.current && value.trim() !== retryContentRef.current) {
      clientMessageIdRef.current = null;
      retryContentRef.current = null;
    }
    setDraft(value);
  }

  const effectiveRealtimeState: TeamChatRealtimeState =
    !enabled || !userId || removedFromTeam ? "disconnected" : realtimeState;

  return {
    messages,
    messageState,
    messageError,
    hasOlder,
    loadingOlder,
    olderError,
    draft,
    sending,
    sendError,
    deletingMessageId,
    actionError,
    realtimeState: effectiveRealtimeState,
    realtimeError,
    removedFromTeam,
    loadMessages,
    loadOlderMessages,
    sendMessage,
    deleteMessage,
    updateDraft,
  };
}
