export type FriendshipStatus = "PENDING" | "ACCEPTED" | "BLOCKED";

export type FriendProfile = {
  name?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
};

export type FriendUser = {
  id: string;
  username: string;
  profile: FriendProfile | null;
};

export type Friendship = {
  friendshipId: string;
  status: FriendshipStatus;
  createdAt: string;
  friend: FriendUser;
};

type FriendRequestBase = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
};

export type IncomingFriendRequest = FriendRequestBase & {
  requester: FriendUser;
};

export type OutgoingFriendRequest = FriendRequestBase & {
  addressee: FriendUser;
};

export type FriendRequest = IncomingFriendRequest | OutgoingFriendRequest;

export type FriendSearchResult = FriendUser & {
  profile: FriendProfile | null;
};

export type BlockedUser = {
  blockId: string;
  createdAt: string;
  user: FriendUser;
};

export type DiscoveredUser = FriendUser & {
  relationship:
    | { status: "NONE" }
    | { status: "FRIENDS" }
    | { status: "INCOMING_REQUEST"; requestId: string }
    | { status: "OUTGOING_REQUEST"; requestId: string };
};

export type DiscoverUsersResponse = {
  data: DiscoveredUser[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};