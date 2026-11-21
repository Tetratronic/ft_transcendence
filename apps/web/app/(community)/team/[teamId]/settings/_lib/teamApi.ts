import { withMutationToast } from '@/lib/mutation-notifications'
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

  uploadImage(file: File) {
    const body = new FormData()
    body.append('image', file)
    const upload = request<{ url?: string }>('/avatar/upload', { method: 'POST', body }).then((image) => {
      if (!image?.url) throw new Error('Could not upload the team image.')
      return image.url
    })
    return withMutationToast(upload, 'Team image uploaded.')
  },

  create(payload: unknown) {
    return withMutationToast(request('/team/create', send('POST', payload)), 'Team created.')
  },

  update(teamId: string, payload: unknown) {
    return withMutationToast(request(`/team/${teamId}`, send('PATCH', payload)), 'Team updated.')
  },

  remove(teamId: string) {
    return withMutationToast(request(`/team/${teamId}`, send('DELETE')), 'Team deleted.')
  },

  leave(teamId: string) {
    return withMutationToast(request(`/team/${teamId}/leave`, send('POST')), 'You left the team.')
  },

  deleteAvatar(teamId: string) {
    return withMutationToast(request(`/avatar/team/${teamId}`, send('DELETE')), 'Team image deleted.')
  },

  /* ---------- members ---------- */
  async getMembers(teamId: string): Promise<TeamMember[]> {
    const data = await request<TeamMember[] | { member: TeamMember[] }>(`/team/${teamId}/members`)
    return Array.isArray(data) ? data : (data.member ?? [])
  },

  removeMember(teamId: string, userId: string) {
    return withMutationToast(request(`/team/${teamId}/member/${userId}`, send('DELETE')), 'Member removed.')
  },

  changeStatus(teamId: string, userId: string, status: TeamStatus) {
    return withMutationToast(
      request(`/team/${teamId}/${userId}/owner`, send('PATCH', { status })),
      status === 'OWNER' ? 'Team ownership transferred.' : 'Member role updated.',
    )
  },

  transferOwnership(teamId: string, userId: string) {
    return teamApi.changeStatus(teamId, userId, 'OWNER')
  },

  /* ---------- invitations ---------- */
  searchUsers(query: string) {
    return request<SearchUser[]>(`/profile/search?name=${encodeURIComponent(query)}`)
  },

  invite(teamId: string, userId: string) {
    return withMutationToast(request(`/team-invite/${teamId}/${userId}`, send('POST')), 'Team invitation sent.')
  },

  // Invitations received by the logged-in user.
  myInvitations() {
    return request<Invitation[]>('userRequests')
  },

  acceptInvitation(id: string) {
    return withMutationToast(request(`/team-invite/${id}/accept`, send('PATCH')), 'Invitation accepted.')
  },

  rejectInvitation(id: string) {
    return withMutationToast(request(`/team-invite/${id}/reject`, send('PATCH')), 'Invitation declined.')
  },
}
