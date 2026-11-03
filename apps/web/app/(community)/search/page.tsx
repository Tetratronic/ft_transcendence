'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, MapPin, Search, Trophy, Users } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { API_URL } from '@/lib/api'
import { findAll } from '@/lib/users'

/* ------------------------------------------------------------------ */
/* 1. PUT YOUR ENDPOINT HERE                                           */
/* ------------------------------------------------------------------ */
// GET {USERS_URL}          -> all users
// GET {USERS_URL}?q=zel    -> users matching "zel"
// Returns an array of users (or { users: [...] } / { data: [...] }).
const USERS_URL = `${API_URL}/profile/search`
const FINDALL = `${API_URL}/profile/all`
const DEBOUNCE_MS = 300

/* ------------------------------------------------------------------ */
/* 2. Types                                                            */
/* ------------------------------------------------------------------ */
type User = {
  id: string
  email?: string
  name: string
  lastName?: string | null
  displayName?: string | null
  imageUrl?: string | null
  headline?: string | null
  team?: string | null
  country?: string | null
  rank?: number | null
}

function toUsers(json: unknown): User[] {
  if (Array.isArray(json)) return json as User[]
  if (json && typeof json === 'object') {
    const obj = json as { users?: unknown; data?: unknown }
    if (Array.isArray(obj.users)) return obj.users as User[]
    if (Array.isArray(obj.data)) return obj.data as User[]
  }
  return []
}

const fullName = (u: User) =>
  u.displayName || [u.name, u.lastName].filter(Boolean).join(' ') || 'Unnamed member'

const initialsOf = (u: User) =>
  `${u.name?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() || '?'

/* ------------------------------------------------------------------ */
/* 3. Pieces                                                           */
/* ------------------------------------------------------------------ */
function UserCard({ user }: { user: User }) {
  return (
    <Link href={`/profile/${encodeURIComponent(user.id)}`} className="group block focus-visible:outline-none">
      <Card className="h-full transition-colors group-hover:bg-accent group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <Avatar className="size-12">
            <AvatarImage
              src={user.imageUrl ? `${API_URL}/avatar/${user.imageUrl}` : undefined}
              alt=""
            />
            <AvatarFallback>{initialsOf(user)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-base">{fullName(user)}</CardTitle>
            <CardDescription className="truncate">@{user.name}</CardDescription>
          </div>
        </CardHeader>

        {(user.headline || user.team || user.country || user.rank != null) && (
          <CardContent className="space-y-3">
            {user.headline && <p className="line-clamp-2 text-sm text-muted-foreground">{user.headline}</p>}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {user.team && (
                <Badge variant="secondary" className="gap-1">
                  <Users className="size-3" />
                  {user.team}
                </Badge>
              )}
              {user.country && (
                <Badge variant="outline" className="gap-1">
                  <MapPin className="size-3" />
                  {user.country}
                </Badge>
              )}
              {user.rank != null && (
                <Badge variant="outline" className="gap-1">
                  <Trophy className="size-3" />
                  Rank #{user.rank}
                </Badge>
              )}
            </div>
          </CardContent>
        )}
      </Card>
    </Link>
  )
}

function GridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-28 w-full" />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Page                                                             */
/* ------------------------------------------------------------------ */
export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  // Fetch whenever the search text changes (debounced).
  // Empty search -> no ?q= -> the backend returns every user.
  useEffect(() => {
    const controller = new AbortController()
    const q = query.trim()

    const timer = setTimeout(async () => {
      setLoading(true)
      setFailed(false)
      try {
        const url = q ? `${USERS_URL}?name=${encodeURIComponent(q)}` : FINDALL
        console.log(url);
        const res = await fetch(url, { credentials: 'include', signal: controller.signal })
        console.log(res);
        if (!res.ok) throw new Error()
        setUsers(toUsers(await res.json()))
        setLoading(false)
      } catch (err) {
        if ((err as Error).name === 'AbortError') return // a newer request replaced this one
        setFailed(true)
        setUsers([])
        setLoading(false)
      }
    }, q ? DEBOUNCE_MS : 0)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const q = query.trim()

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Find members</h1>
        <p className="mt-2 text-sm text-muted-foreground">Search by display name or handle.</p>
      </header>

      <div className="relative mb-8">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          role="searchbox"
          aria-label="Search members"
          placeholder="Search for a name or handle"
          autoComplete="off"
          autoFocus
          className="pl-9 pr-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {loading && users.length > 0 && (
          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {loading && users.length === 0 && <GridSkeleton />}

      {failed && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Could not load members</CardTitle>
            <CardDescription>Check your connection and try typing again.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && !failed && users.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{q ? `No members found for “${q}”` : 'No members yet'}</CardTitle>
            <CardDescription>
              {q ? 'Check the spelling, or try a shorter part of the name.' : 'Members will show up here once they join.'}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!failed && users.length > 0 && (
        <section aria-label="Search results">
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {users.length} {users.length === 1 ? 'member' : 'members'} {q ? 'found' : 'in total'}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {users.map((user) => (
              <li key={user.id ?? user.email ?? user.name}>
                <UserCard user={user} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}