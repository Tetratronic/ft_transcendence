import { io, type Socket } from "socket.io-client";
import { API_URL } from "@/lib/api";
import type { TeamChatDeletedPayload, TeamChatMessage } from "@/lib/team-chat-api";

export type TeamChatServerEvents = {
  "team-chat.joined": (payload: { teamId: string }) => void;
  "team-chat.left": (payload: { teamId: string }) => void;
  "team-chat.message.created": (message: TeamChatMessage) => void;
  "team-chat.message.deleted": (payload: TeamChatDeletedPayload) => void;
  "team-chat.member.removed": (payload: { teamId: string }) => void;
  exception: (payload: unknown) => void;
};

export type TeamChatClientEvents = {
  "team-chat.join": (payload: { teamId: string }) => void;
  "team-chat.leave": (payload: { teamId: string }) => void;
  "team-chat.message.send": (payload: {
    teamId: string;
    content: string;
    replyToMessageId?: string;
    clientMessageId?: string;
  }) => void;
};

export type TeamChatSocket = Socket<TeamChatServerEvents, TeamChatClientEvents>;

export function createTeamChatSocket(): TeamChatSocket {
  const apiOrigin = new URL(API_URL, window.location.origin).origin;
  return io(apiOrigin, {
    path: "/socket.io/",
    withCredentials: true,
    autoConnect: false,
  }) as TeamChatSocket;
}
