export type TeamRole = "OWNER" | "ADMIN" | "USER";
export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELED";

/** Simplified role of the current viewer on a team page. */
export type ViewerRole = "admin" | "member" | "visitor";

export const TEAM_ROLES: readonly TeamRole[] = ["USER", "ADMIN", "OWNER"];

export type TeamSummary = {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  category?: string[];
  status: boolean;
  country?: string | null;
};

export type Team = TeamSummary & {
  tagline?: string | null;
  bio: string;
  requirement?: string | null;
  ranking?: string | null;
  category: string[];
  website?: string;
  github?: string;
  discord?: string;
  ctftimeUrl?: string;
  Owner_id: string;
  created: string;
};

export type TeamMember = {
  id: string;
  profileId?: string | null;
  username?: string;
  name: string;
  lastname: string;
  imageUrl: string;
  role: TeamRole;
  User_id: string;
};

/** User returned by `/profile/search?name=...` when inviting members. */
export type SearchUser = {
  id: string;
  id_user: string;
  imageUrl: string | null;
  name: string | null;
  lastName: string | null;
};

export type RequestUser = {
  id: string;
  username: string;
  profile?: {
    name: string | null;
    lastName: string | null;
  } | null;
};

/** Incoming join request or outgoing team invitation displayed in team tabs. */
export type TeamRequest = {
  id: string;
  status: RequestStatus;
  createdAt: string;
  senderId?: string;
  sender?: RequestUser;
  inviteeId?: string;
  invitee?: RequestUser;
};

/** Current user's own join request status for a specific team. */
export type MyJoinRequest = {
  id: string;
  status: RequestStatus;
  createdAt: string;
  expireDate: string;
  expired: boolean;
};

/** Invitation received by the logged-in user (shown on /team/invitations). */
export type UserInvitation = {
  id: string;
  expireDate: string;
  team: { name: string };
  inviter: { username: string };
};

/** Team invitation item used by settings MyInvitations. */
export type Invitation = {
  id: string;
  team: {
    name: string;
    imageUrl?: string | null;
  };
  invitedBy?: string | null;
};

/** Paginated team post item returned by `/posts/team/:teamId`. */
export type TeamPost = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    profile: {
      id: string;
      name: string | null;
      lastName: string | null;
      imageUrl: string | null;
    } | null;
  };
  category: { name: string };
  team: { name: string; slug: string; imageUrl: string | null } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export type TeamPostsPage = {
  items: TeamPost[];
  page: number;
  total: number;
  totalPages: number;
};
