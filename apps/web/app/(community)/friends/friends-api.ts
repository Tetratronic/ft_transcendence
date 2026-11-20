import { withMutationToast } from "@/lib/mutation-notifications";
import { apiFetch } from "@/lib/api-client";
import type { BlockedUser, DiscoverUsersResponse, FriendSearchResult, Friendship, FriendshipStatus, FriendUser, IncomingFriendRequest, OutgoingFriendRequest } from "./types";

type FriendshipRecord = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
};

type BlockRecord = {
  id: string;
  blockerId: string;
  blockedId: string;
  createdAt: string;
};

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "message" in body) {
      const message = body.message;
      if (typeof message === "string")
        return message;
      // Handle the case where the message is an array of strings
      if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
        return message.join(", ");
      }
    }
  } catch {
    // Non-JSON error responses use the status fallback below.
  }

  return `Request failed (${response.status})`;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  // apiFetch: Wrapper function use to make API requests to the backend
  const response = await apiFetch(path, options);
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  return response.json() as Promise<T>;
}

export function getFriends(): Promise<Friendship[]> {
  return requestJson("/friends");
}

// encodeURIComponent: convert the query to a URL, 'i love c++' => 'i%20love%20c%2B%2B'
export function searchUsers(query: string): Promise<FriendSearchResult[]> {
  return requestJson(`/friends/search?q=${encodeURIComponent(query)}`);
}

export function discoverUsers(page = 1, limit = 20, signal?: AbortSignal): Promise<DiscoverUsersResponse> {
  return requestJson(`/friends/discover?page=${page}&limit=${limit}`, { signal });
}

export function sendFriendRequest(addresseeId: string): Promise<FriendshipRecord & { addressee: FriendUser }> {
  return withMutationToast(
    requestJson<FriendshipRecord & { addressee: FriendUser }>("/friends/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addresseeId }),
    }),
    "Friend request sent.",
  );
}

export function acceptFriendRequest(requestId: string): Promise<FriendshipRecord> {
  return withMutationToast(
    requestJson<FriendshipRecord>(`/friends/${encodeURIComponent(requestId)}/accept`, {
      method: "PATCH",
    }),
    "Friend request accepted.",
  );
}

export function rejectFriendRequest(requestId: string, action: "decline" | "cancel" = "decline"): Promise<FriendshipRecord> {
  return withMutationToast(
    requestJson<FriendshipRecord>(`/friends/${encodeURIComponent(requestId)}`, {
      method: "DELETE",
    }),
    action === "cancel" ? "Friend request cancelled." : "Friend request declined.",
  );
}

export function getBlockedUsers(): Promise<BlockedUser[]> {
  return requestJson("/friends/blocked");
}

export function blockUser(targetUserId: string): Promise<BlockRecord> {
  return withMutationToast(
    requestJson<BlockRecord>(`/friends/block/${encodeURIComponent(targetUserId)}`, {
      method: "POST",
    }),
    "User blocked.",
  );
}

export function unblockUser(targetUserId: string): Promise<BlockRecord> {
  return withMutationToast(
    requestJson<BlockRecord>(`/friends/block/${encodeURIComponent(targetUserId)}`, {
      method: "DELETE",
    }),
    "User unblocked.",
  );
}
