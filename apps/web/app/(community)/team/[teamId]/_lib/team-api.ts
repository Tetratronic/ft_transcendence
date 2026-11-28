import { ApiError, apiFetch, extractApiMessage } from "@/lib/api-client"
import { withMutationToast } from "@/lib/mutation-notifications";
import type { CurrentUser } from "@/hooks/use-current-user";
import type { TeamRequest } from "../../_lib/types";

type teamInvitations = TeamRequest;
type JoinRequest = TeamRequest;



// All backend paths in one place (API_URL is added for you)
export const endpoints = {
  // GET: the logged in user
  me: "/auth/me",
  CancelInvite: (teamId: string, invite: string) => `/team-invite/${teamId}/${invite}/cancel`,
  deleteInvite: (teamId: string) => ``,
  TeamRequests: (teamId: string) => `/team-invite/${teamId}/teamRequests`,
  // GET: all join requests of this team (TeamJoinController.findAll)
  joinRequests: (teamId: string) => `/team/${teamId}/team-join`,
  // GET: current user's own join request status for this team
  myJoinRequest: (teamId: string) => `/team/${teamId}/team-join/me`,
  // PATCH: accept one join request
  acceptRequest: (teamId: string, requestId: string) =>
    `/team/${teamId}/team-join/${requestId}/accept`,
  // PATCH: reject one join request
  rejectRequest: (teamId: string, requestId: string) =>
    `/team/${teamId}/team-join/${requestId}/reject`,
  // POST: the current user asks to join this team (TeamJoinController.create)
  sendJoinRequest: (teamId: string) => `/team/${teamId}/team-join`,
  // POST: the current user leaves this team (TeamController.LeaveTeam)
  leaveTeam: (teamId: string) => `/team/${teamId}/leave`,
  // POST: create a post in this team (no post controller was shared yet, fill this in)
  createPost: (teamId: string) => "",
  
}

// One small helper used by all the functions below
async function request(path: string, options: RequestInit = {}) {
  if (path === "") {
    throw new Error("Endpoint is empty. Fill it in team-api.ts")
  }

  const response = await apiFetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(extractApiMessage(body, "Could not complete the team request."), response.status)
  }
  return response
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await request(endpoints.me)
  return response.json()
}
export async function getInvitations(teamId: string): Promise<teamInvitations[]> {
  const response = await request(endpoints.TeamRequests(teamId))
  return response.json()
}
// If your backend returns { requests: [...] } change this to: return data.requests
export async function getJoinRequests(teamId: string): Promise<JoinRequest[]> {
  const response = await request(endpoints.joinRequests(teamId))
  return response.json()
}
export async function cancelInvitations(teamId: string, invited: string): Promise<void> {
  await withMutationToast(request(endpoints.CancelInvite(teamId, invited), { method: "PATCH" }), "Invitation cancelled.")
}

export async function answerJoinRequest(
  teamId: string,
  requestId: string,
  accept: boolean
) {
  // two different routes: /accept and /reject (no body needed)
  const path = accept
    ? endpoints.acceptRequest(teamId, requestId)
    : endpoints.rejectRequest(teamId, requestId)

  await withMutationToast(request(path, { method: "PATCH" }), accept ? "Join request accepted." : "Join request declined.")
}

export type MyJoinRequest = {
  id: string
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELED"
  createdAt: string
  expireDate: string
  expired: boolean
}

export async function getMyJoinRequest(
  teamId: string,
  signal?: AbortSignal
): Promise<MyJoinRequest | null> {
  const response = await request(endpoints.myJoinRequest(teamId), { signal })
  const text = await response.text()
  return text ? (JSON.parse(text) as MyJoinRequest) : null
}

export async function sendJoinRequest(teamId: string) {
  await withMutationToast(request(endpoints.sendJoinRequest(teamId), { method: "POST" }), "Join request sent.")
}

export async function leaveTeam(teamId: string) {
  await withMutationToast(request(endpoints.leaveTeam(teamId), { method: "POST" }), "You left the team.")
}

export async function createPost(teamId: string, text: string) {
  await request(endpoints.createPost(teamId), {
    method: "POST",
    body: JSON.stringify({ text }),
  })
}