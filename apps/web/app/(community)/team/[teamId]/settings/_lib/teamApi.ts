import { apiFetch } from '@/lib/api-client'
import type { Invitation, Me, SearchUser, Team, TeamMember, TeamStatus } from './types'

// Every backend call lives here. If a route differs in NestJS, change it in this file only.

// The backend may return the error message as a string or as an array.
function getErrorMessage(json: unknown): string {
  const message = (json as { message?: unknown } | null)?.message

  if (Array.isArray(message)) return message.join(', ')
  if (typeof message === 'string') return message
  return 'Something went wrong.'
}

// Calls the API, returns the JSON, and throws an Error with the message on failure.
async function request<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init)
  const json = await response.json().catch(function () {
    return null // DELETE may have no body
  })

  if (!response.ok) throw new Error(getErrorMessage(json))
  return json as T
}

// Builds the request options: method, JSON header and optional body.
function send(method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }
}

export const teamApi = {
  me() {
    return request<Me>('/auth/me')
  },

  /* ---------- team ---------- */
  async getTeam(teamId: string): Promise<Team> {
    const data = await request<Team | Team[]>(`/team/${teamId}`)
    return Array.isArray(data) ? data[0] : data
  },

  create(payload: unknown) {
    return request('/team/create', send('POST', payload))
  },

  update(teamId: string, payload: unknown) {
    return request(`/team/${teamId}`, send('PATCH', payload))
  },

  remove(teamId: string) {
    return request(`/team/${teamId}`, send('DELETE'))
  },

  leave(teamId: string) {
    return request(`/team/${teamId}/leave`, send('POST'))
  },

  deleteAvatar(teamId: string) {
    return request(`/avatar/team/${teamId}`, send('DELETE'))
  },

  /* ---------- members ---------- */
  async getMembers(teamId: string): Promise<TeamMember[]> {
    const data = await request<TeamMember[] | { member: TeamMember[] }>(`/team/${teamId}/members`)
    return Array.isArray(data) ? data : (data.member ?? [])
  },

  removeMember(teamId: string, userId: string) {
    return request(`/team/${teamId}/member/${userId}`, send('DELETE'))
  },

  changeStatus(teamId: string, userId: string, status: TeamStatus) {
    return request(`/team/${teamId}/${userId}/owner`, send('PATCH', { status }))
  },

  transferOwnership(teamId: string, userId: string) {
    return request(`/team/${teamId}/${userId}/owner`, send('PATCH', { userId }))
  },

  /* ---------- invitations ---------- */
  searchUsers(query: string) {
    return request<SearchUser[]>(`/profile/search?name=${encodeURIComponent(query)}`)
  },

  invite(teamId: string, userId: string) {
    return request(`/team-invite/${teamId}/${userId}`, send('POST'))
  },

  // Invitations received by the logged-in user.
  myInvitations() {
    return request<Invitation[]>('userRequests')
  },

  acceptInvitation(id: string) {
    return request(`/team-invite/${id}/accept`, send('POST'))
  },

  rejectInvitation(id: string) {
    return request(`/team-invite/${id}/reject`, send('POST'))
  },
}