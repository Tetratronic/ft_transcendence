import { apiFetch } from '@/lib/api-client'
import type { Invitation, Me, SearchUser, Team, TeamMember } from './types'

/* ------------------------------------------------------------------
 * Every backend call lives here. If a route name differs in your
 * NestJS controllers, change it in this one file only.
 * ------------------------------------------------------------------ */

// The backend (class-validator) may return message as a string or an array.
function messageFrom(json: unknown): string {
  const message = (json as { message?: unknown } | null)?.message
  if (Array.isArray(message)) return message.join(', ')
  if (typeof message === 'string') return message
  return 'Something went wrong.'
}

// Calls the API, returns parsed JSON, throws Error(message) on failure.
async function request<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init)
  const json = await response.json().catch(() => null) // DELETE may have no body
  if (!response.ok) throw new Error(messageFrom(json))
  return json as T
}

function send(method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }
}

export const teamApi = {
  me: () => request<Me>('/auth/me'),

  /* ---------- team ---------- */
  async getTeam(teamId: string): Promise<Team> {
    const data = await request<Team | Team[]>(`/team/${teamId}`)
    return Array.isArray(data) ? data[0] : data
  },
  async getMembers(teamId: string): Promise<TeamMember[]> {
    const data = await request<TeamMember[] | { member: TeamMember[] }>(`/team/${teamId}/members`)
    return Array.isArray(data) ? data : (data.member ?? [])
  },
  create: (payload: unknown) => request('/team/create', send('POST', payload)),
  update: (teamId: string, payload: unknown) => request(`/team/${teamId}`, send('PATCH', payload)),
  remove: (teamId: string) => request(`/team/${teamId}`, send('DELETE')),

  /* ---------- members ---------- */
  removeMember: (teamId: string, userId: string) =>
    request(`/team/${teamId}/members/${userId}`, send('DELETE')),
  transferOwnership: (teamId: string, userId: string) =>
    request(`/team/${teamId}/owner`, send('PATCH', { userId })),

  /* ---------- invitations ---------- */
  searchUsers: (query: string) =>
    request<SearchUser[]>(`/user/search?q=${encodeURIComponent(query)}`),
  invite: (teamId: string, userId: string) =>
    request(`/team/${teamId}/invitations`, send('POST', { userId })),

  // invitations received by the logged-in user
  myInvitations: () => request<Invitation[]>('/invitations/me'),
  acceptInvitation: (id: string) => request(`/invitations/${id}/accept`, send('POST')),
  rejectInvitation: (id: string) => request(`/invitations/${id}/reject`, send('POST')),
}
