'use client'

// app/team/[teamId]/settings/page.tsx
import { use, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { AppShell } from '@/components/app-shell'

import DangerZone from './_components/DangerZone'
import InviteUsers from './_components/InviteUsers'
import MembersList from './_components/MembersList'
import TeamForm from './_components/TeamForm'
import { teamApi } from './_lib/teamApi'
import { teamToFormValues } from './_lib/teamForm'
import { useTeamSettings } from './_lib/useTeamSettings'

export default function TeamSettingsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = use(params)
  const router = useRouter()
  const { team, members, me, myRole, loading, error, reload } = useTeamSettings(teamId)

  const canManage = myRole === 'OWNER' || myRole === 'ADMIN'
  const isOwner = myRole === 'OWNER'

  // Not logged in / not in the team / plain member -> leave this page.
  useEffect(() => {
    if (!loading && !error && !canManage) router.replace(`/team/${teamId}`)
  }, [loading, error, canManage, router, teamId])

  if (loading) return <AppShell><p className="p-8">Loading...</p></AppShell>
  if (error) return <AppShell><p className="p-8 text-destructive">{error}</p></AppShell>
  if (!team || !me || !myRole || !canManage) return null

  return (
    <>
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8">
        <h1 className="text-2xl font-semibold">Team settings</h1>

        <TeamForm
          title="Edit team"
          submitLabel="Save changes"
          initialValues={teamToFormValues(team)}
          onSubmit={async (payload) => {
            await teamApi.update(team.id, payload)
            await reload()
          }}
        />

        <InviteUsers teamId={team.id} memberIds={members.map((m) => m.User_id)} />

        <MembersList
          teamId={team.id}
          members={members}
          myId={me.id}
          myRole={myRole}
          onChanged={reload}
        />

        {isOwner && <DangerZone team={team} members={members} myId={me.id} onChanged={reload} />}
      </div>
    </>
  )
}
