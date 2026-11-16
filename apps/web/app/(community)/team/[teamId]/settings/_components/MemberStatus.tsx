'use client'

import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { teamApi } from '../_lib/teamApi'
import type { Team, TeamMember, TeamStatus } from '../_lib/types'

type Props = {
  team: Team
  members: TeamMember[]
  myId: string
  onChanged: () => void
}

const STATUSES: TeamStatus[] = ['USER', 'ADMIN', 'OWNER']

// Owner only: change the status of other members.
export default function MemberStatus({ team, members, myId, onChanged }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  // Choices made in the dropdowns but not saved yet: { userId: status }
  const [selected, setSelected] = useState<Record<string, TeamStatus>>({})

  function choose(userId: string, status: TeamStatus) {
    setSelected({ ...selected, [userId]: status })
  }

  async function save(userId: string) {
    const status = selected[userId]
    if (!status) return

    setError(null)
    setSavingId(userId)
    try {
      await teamApi.changeStatus(team.id, userId, status)

      // Remove the pending choice, the list will show the saved value.
      const rest = { ...selected }
      delete rest[userId]
      setSelected(rest)

      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change status.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Members status</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {members
          .filter((m) => m.User_id !== myId)
          .map((m) => {
            const current = selected[m.User_id] ?? m.role
            const changed = current !== m.role

            return (
              <div key={m.User_id} className="flex items-center justify-between gap-4">
                <span className="text-sm">{`${m.name} ${m.lastname}`.trim() || m.User_id}</span>

                <div className="flex gap-2">
                  <Select
                    value={current}
                    disabled={savingId === m.User_id}
                    onValueChange={(value) => value && choose(m.User_id, value as TeamStatus)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    disabled={!changed || savingId === m.User_id}
                    onClick={() => save(m.User_id)}
                  >
                    {savingId === m.User_id ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>
            )
          })}
      </CardContent>
    </Card>
  )
}