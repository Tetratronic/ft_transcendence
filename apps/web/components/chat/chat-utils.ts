import type { Friendship, FriendUser } from "@/app/(community)/friends/types";
import type { ChatConversation } from "@/lib/chat-api";

export type ConversationListState = "loading" | "error" | "ready";
export type MessageState = "idle" | "loading" | "error" | "ready";

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function userName(user: FriendUser | ChatConversation["participant"] | null | undefined) {
  return user?.profile?.name?.trim() || user?.username || "Unknown user";
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

export function formatTime(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay = new Date().toDateString() === date.toDateString();
  return new Intl.DateTimeFormat(undefined, sameDay
    ? { hour: "numeric", minute: "2-digit" }
    : { month: "short", day: "numeric" }).format(date);
}

export function friendDisplayName(friend: Friendship["friend"]) {
  return friend.profile?.name?.trim() || friend.username;
}
