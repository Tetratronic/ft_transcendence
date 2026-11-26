'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/lib/api-client'
import { teamApi } from './teamApi'
import type { Me, Role, Team, TeamMember } from './types'

// Loads everything the settings page needs and exposes reload().
export function useTeamSettings(teamId: string) {
  const [team, setTeam] = useState<Team | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [errorStatus, setErrorStatus] = useState<number | null>(null)

  const reload = useCallback(async () => {
    try {

      const [team, members, me] = await Promise.all([
        teamApi.getTeam(teamId),
        teamApi.getMembers(teamId),
        teamApi.me(),
      ])
      setTeam(team)
      setMembers(members)
      setMe(me)
      setError(null)
      setErrorStatus(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the team.')
      setErrorStatus(err instanceof ApiError ? err.status : null)
    } finally {
      setLoading(false)
    }
  }, [teamId])

  useEffect(() => {
    reload()
  }, [reload])

  // The logged-in user's role in this team (undefined = not a member).
  const myRole: Role | undefined = members.find((m) => m.User_id === me?.id)?.role

  return { team, members, me, myRole, loading, error, errorStatus, reload }
}
