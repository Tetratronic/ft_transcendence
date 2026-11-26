'use client'

// app/team/[teamId]/settings/page.tsx
import { use, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { AppShell } from '@/components/app-shell'

import DangerZone from './_components/DangerZone'
import InviteUsers from './_components/InviteUsers'
import LeaveTeam from './_components/LeaveTeam'
import MembersList from './_components/MembersList'
import TeamForm from './_components/TeamForm'
import { teamApi } from './_lib/teamApi'
import { teamToFormValues } from './_lib/teamForm'
import { useTeamSettings } from './_lib/useTeamSettings'
import MemberStatus from './_components/MemberStatus'
import { canDeleteTeams, canManageTeams } from '@/lib/moderation-permissions'

export default function TeamSettingsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = use(params)
  const router = useRouter()
  const { team, members, me, myRole, loading, error, errorStatus, reload } = useTeamSettings(teamId)

  const canManageMembers = myRole === 'OWNER' || myRole === 'ADMIN'
  const canManage = canManageMembers || Boolean(me && canManageTeams(me.role))
  const canDelete = myRole === 'OWNER' || Boolean(me && canDeleteTeams(me.role))
  const isOwner = myRole === 'OWNER'
  const isAdminNotOwner = myRole === 'ADMIN' && team?.Owner_id !== me?.id

  // Redirect on expired session (401) or missing team (404).
  useEffect(() => {
    if (loading) return
    if (errorStatus === 401) {
      router.replace('/login')
      return
    }
    if (errorStatus === 404) {
      router.replace('/team')
      return
    }
    if (!error && !canManage) router.replace(`/team/${teamId}`)
  }, [loading, error, errorStatus, canManage, router, teamId])

  if (loading) return <AppShell><p className="p-8">Loading...</p></AppShell>
  if (error) return <AppShell><p className="p-8 text-destructive">{error}</p></AppShell>
  if (!team || !me || !canManage) return null
  

  return (
    <>
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8">
        <h1 className="text-2xl font-semibold">Team settings</h1>

        <TeamForm
          title="Edit team"
          submitLabel="Saved changes"
          initialValues={teamToFormValues(team)}
          onSubmit={async (payload) => {
            await teamApi.update(teamId, payload)
            await reload()
          }}
          onDeleteImage={async () => {
            await teamApi.deleteAvatar(team.id)
            await reload()
          }}
        />

        {canManageMembers && (
          <>
            <InviteUsers
              teamId={teamId}
              memberIds={members.map((m) => m.User_id)}
              onRefresh={reload}
            />

            <MembersList
              teamId={teamId}
              members={members}
              myId={me.id}
              myRole={myRole!}
              onChanged={reload}
            />
          </>
        )}

        {isOwner && (
          <MemberStatus team={team} members={members} myId={me.id} onChanged={reload} />
        )}

        {canDelete && <DangerZone team={team} />}
        {isAdminNotOwner && <LeaveTeam team={team} />}
      </div>
    </>
  )
}
