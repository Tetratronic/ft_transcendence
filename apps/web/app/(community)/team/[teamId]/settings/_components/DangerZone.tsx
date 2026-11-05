'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

import { teamApi } from '../_lib/teamApi'
import type { Team, TeamMember } from '../_lib/types'

type Props = {
  team: Team
  members: TeamMember[] // used to choose the new owner
  myId: string
  onChanged: () => void
}

// Owner only: transfer ownership or delete the team.
export default function DangerZone({ team, members, myId, onChanged }: Props) {
  const router = useRouter()
  const [newOwnerId, setNewOwnerId] = useState('')
  const [confirmName, setConfirmName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const candidates = members.filter((m) => m.User_id !== myId)
  const newOwner = candidates.find((m) => m.User_id === newOwnerId)

  async function transfer() {
    setError(null)
    try {
      await teamApi.transferOwnership(team.id, newOwnerId)
      setNewOwnerId('')
      onChanged() // role changes to ADMIN, the page then hides this section
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not transfer ownership.')
    }
  }

  async function deleteTeam() {
    setError(null)
    try {
      await teamApi.remove(team.id)
      router.push('/team')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the team.')
    }
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-destructive">Danger zone</CardTitle>
        <CardDescription>Only the owner can do these actions.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* ---------- Transfer ownership ---------- */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Transfer ownership</h3>
          <p className="text-sm text-muted-foreground">
            The new owner takes over and you become an admin.
          </p>

          <div className="flex gap-2">
            <select
              value={newOwnerId}
              onChange={(e) => setNewOwnerId(e.target.value)}
              className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Choose a member</option>
              {candidates.map((m) => (
                <option key={m.User_id} value={m.User_id}>
                  {`${m.name} ${m.lastname}`.trim() || m.User_id}
                </option>
              ))}
            </select>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={!newOwnerId}>
                  Transfer
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Transfer ownership?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {newOwner?.name} {newOwner?.lastname} will become the owner of {team.name}.
                    You will become an admin.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={transfer}>Transfer</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* ---------- Delete team ---------- */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Delete team</h3>
          <p className="text-sm text-muted-foreground">This cannot be undone.</p>

          <AlertDialog onOpenChange={() => setConfirmName('')}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete team</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {team.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Type <strong>{team.name}</strong> to confirm.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction disabled={confirmName !== team.name} onClick={deleteTeam}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}
