import { apiFetch } from "@/lib/api-client";

export type TeamChatUser = {
  id: string;
  username: string;
  profile: {
    name: string | null;
    imageUrl: string | null;
  } | null;
};

export type TeamChatMessage = {
  id: string;
  teamId: string;
  senderId: string;
  content: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  replyToMessageId: string | null;
  clientMessageId: string | null;
  sender: TeamChatUser;
  replyTo?: {
    id: string;
    content: string | null;
    senderId: string;
    deletedAt: string | null;
  } | null;
};

export type TeamChatDisplayMessage = TeamChatMessage & {
  sendState?: "pending" | "failed";
};

export type TeamChatMessagePage = {
  teamId: string;
  messages: TeamChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type TeamChatDeletedPayload = {
  teamId: string;
  messageId: string;
  deletedAt: string;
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
    // Non-JSON responses fall back to the HTTP status message.
  }

  return `Team chat request failed (${response.status})`;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  return response.json() as Promise<T>;
}

export function getTeamChatMessages(
  teamId: string,
  cursor?: string | null,
  signal?: AbortSignal,
): Promise<TeamChatMessagePage> {
  const params = new URLSearchParams({ limit: "30" });
  if (cursor) params.set("cursor", cursor);
  return requestJson(
    `/team/${encodeURIComponent(teamId)}/chat/messages?${params.toString()}`,
    { signal },
  );
}

export function sendTeamChatMessage(
  teamId: string,
  content: string,
  clientMessageId: string,
  signal?: AbortSignal,
): Promise<TeamChatMessage> {
  return requestJson(`/team/${encodeURIComponent(teamId)}/chat/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, clientMessageId }),
    signal,
  });
}

export function deleteTeamChatMessage(
  teamId: string,
  messageId: string,
  signal?: AbortSignal,
): Promise<TeamChatDeletedPayload> {
  return requestJson(
    `/team/${encodeURIComponent(teamId)}/chat/messages/${encodeURIComponent(messageId)}`,
    {
      method: "DELETE",
      signal,
    },
  );
}
