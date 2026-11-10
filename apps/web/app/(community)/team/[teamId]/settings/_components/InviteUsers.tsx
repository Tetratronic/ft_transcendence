'use client'

import { useEffect, useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

import { teamApi } from '../_lib/teamApi'
import type { SearchUser } from '../_lib/types'
import UserAvatar from './UserAvatar'

type Props = {
  teamId: string
  memberIds: string[] // users already in the team, hidden from results
}

// Search users by username and send them an invitation.
export default function InviteUsers({ teamId, memberIds }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchUser[]>([])
  const [invited, setInvited] = useState<string[]>([]) // ids invited in this session
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  // Search 300ms after the user stops typing.
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        setResults(await teamApi.searchUsers(query.trim()))
      } catch {
        setResults([])
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query])
  console.log("results ", results);
  console.log("invt", invite);
  console.log("massge", message);
  async function invite(user: SearchUser) {
    setMessage(null)
    try {
      await teamApi.invite(teamId, user.id)
      setInvited((prev) => [...prev, user.id])
      setMessage({ text: `Invitation sent to ${user.userName}.`, ok: true })
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Could not send invitation.', ok: false })
    }
  }

  const visible = results.filter((u) => !memberIds.includes(u.id))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invite people</CardTitle>
        <CardDescription>They join the team after they accept the invitation.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username"
        />

        {message && (
          <Alert variant={message.ok ? 'default' : 'destructive'}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {query.trim().length >= 2 && visible.length === 0 && (
          <p className="text-sm text-muted-foreground">No users found.</p>
        )}

        <ul className="space-y-2">
          {visible.map((user) => (
            <li key={user.id} className="flex items-center gap-3">
              <UserAvatar name={user.userName} imageUrl={user.imageUrl} />
              <span className="flex-1 truncate text-sm font-medium">{user.userName}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={invited.includes(user.id)}
                onClick={() => invite(user)}
              >
                {invited.includes(user.id) ? 'Invited' : 'Invite'}
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
