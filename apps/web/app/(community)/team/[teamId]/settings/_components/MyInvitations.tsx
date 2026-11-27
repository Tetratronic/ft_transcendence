'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { isApiStatus } from '@/lib/api-client'

import { teamApi } from '../_lib/teamApi'
import type { Invitation } from '../../../_lib/types'
import UserAvatar from './UserAvatar'

// For the invited user: accept or reject. Put it on your /team page.
export default function MyInvitations({ onAccepted }: { onAccepted?: () => void }) {
  const router = useRouter()
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setInvitations(await teamApi.myInvitations())
    } catch {
      setInvitations([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function answer(invitation: Invitation, accept: boolean) {
    setError(null)
    try {
      if (accept) await teamApi.acceptInvitation(invitation.id)
      else await teamApi.rejectInvitation(invitation.id)
      await load()
      if (accept) onAccepted?.()
    } catch (err) {
      if (isApiStatus(err, 401)) {
        router.replace('/login')
        return
      }
      const message = err instanceof Error ? err.message : 'Could not answer the invitation.'
      if (isApiStatus(err, 404, 409)) {
        await load()
        if (isApiStatus(err, 409) && message.toLowerCase().includes('already in this team')) {
          onAccepted?.()
        }
      }
      setError(message)
    }
  }

  if (invitations.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team invitations</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {invitations.map((invitation) => (
          <div key={invitation.id} className="flex items-center gap-3">
            <UserAvatar name={invitation.team.name} imageUrl={invitation.team.imageUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{invitation.team.name}</p>
              {invitation.invitedBy && (
                <p className="truncate text-xs text-muted-foreground">
                  invited by {invitation.team.name}
                </p>
              )}
            </div>
            <Button size="sm" onClick={() => answer(invitation, true)}>
              Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => answer(invitation, false)}>
              Reject
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
