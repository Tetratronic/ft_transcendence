'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Clock, ExternalLink, MapPin } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { API_URL } from '@/lib/api'
import { ProfilePosts } from '@/components/profile-posts'
import { apiFetch } from '@/lib/api-client'
import InviteFeat from './inviteFeat'
/* ------------------------------------------------------------------ */
/* 1. PUT YOUR ENDPOINT HERE                                           */
/* ------------------------------------------------------------------ */
// GET {PROFILE_URL}/{username} -> public profile of that user (404 if it does not exist)
const PROFILE_URL = `/profile`

/* ------------------------------------------------------------------ */
/* 2. Types and static config                                          */
/* ------------------------------------------------------------------ */
type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'

type LinkKey = 'github' | 'twitter' | 'linkedin' | 'website' | 'blog' | 'discord' | 'hackthebox' | 'tryhackme' | 'ctftime'

type Profile = {
  id_user: string | null
  username: string | null
  imageUrl: string | null
  name: string | null
  lastName: string | null
  headline: string | null
  bio: string | null
  country: string | null
  timezone: string | null
  skills: string[]
  interests: string[]
  tools: string[]
  level: Level | null
} & Record<LinkKey, string | null>

const LEVEL_LABELS: Record<Level, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  EXPERT: 'Expert',
}

const LINKS: { key: LinkKey; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'twitter', label: 'X / Twitter' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'website', label: 'Website' },
  { key: 'blog', label: 'Blog' },
  { key: 'discord', label: 'Discord' },
  { key: 'hackthebox', label: 'Hack The Box' },
  { key: 'tryhackme', label: 'TryHackMe' },
  { key: 'ctftime', label: 'CTFtime' },
]

type Status = 'loading' | 'ready' | 'not-found' | 'error'

/* ------------------------------------------------------------------ */
/* 3. Helpers                                                          */
/* ------------------------------------------------------------------ */
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

// Email is deliberately not part of a public profile.
function normalize(data: Record<string, unknown>): Profile {
  const level = str(data.level)
  const auth = typeof data.auth === 'object' && data.auth !== null ? (data.auth as Record<string, unknown>) : null
  return {
    id_user: str(data.id_user),
    username: str(auth?.username) ?? str(data.username),
    imageUrl: str(data.imageUrl),
    name: str(data.name),
    lastName: str(data.lastName),
    headline: str(data.headline),
    bio: str(data.bio),
    country: str(data.country),
    timezone: str(data.timezone),
    skills: list(data.skills),
    interests: list(data.interests),
    tools: list(data.tools),
    level: level && level in LEVEL_LABELS ? (level as Level) : null,
    github: str(data.github),
    twitter: str(data.twitter),
    linkedin: str(data.linkedin),
    website: str(data.website),
    blog: str(data.blog),
    discord: str(data.discord),
    hackthebox: str(data.hackthebox),
    tryhackme: str(data.tryhackme),
    ctftime: str(data.ctftime),
  }
}

// Only http(s) links become clickable. Blocks "javascript:" and similar values.
function safeHref(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function localTime(timezone: string): string | null {
  try {
    return new Intl.DateTimeFormat(undefined, { timeStyle: 'short', timeZone: timezone }).format(new Date())
  } catch {
    return null
  }
}

function decode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/* ------------------------------------------------------------------ */
/* 4. Small display pieces                                             */
/* ------------------------------------------------------------------ */
function TagGroup({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <Badge key={item} variant="secondary">{item}</Badge>
        ))}
      </div>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-10">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-48 w-full" />
    </main>
  )
}

function Message({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/search" className="text-sm font-medium hover:underline">
            Back to members
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Page: /profile/[username]                                        */
/* ------------------------------------------------------------------ */
export default function ProfilePage() {
  // No props: the username comes from the URL segment [username]
  const params = useParams<{ username: string }>()
  const raw = params.username
  const username = decode(Array.isArray(raw) ? raw[0] : raw ?? '')

  const [profileState, setProfileState] = useState<{
    username: string
    status: Exclude<Status, 'loading'>
    profile: Profile | null
  } | null>(null)

  useEffect(() => {
    if (!username) return
    const controller = new AbortController()

    ;(async () => {
      try {
        const res = await apiFetch(`${PROFILE_URL}/${encodeURIComponent(username)}`, {
          signal: controller.signal,
        })
        if (res.status === 404) {
          setProfileState({ username, status: 'not-found', profile: null })
          return
        }
        if (!res.ok) throw new Error()
        const normalized = normalize(await res.json())
        if (!controller.signal.aborted) {
          setProfileState({ username, status: 'ready', profile: normalized })
        }
      } catch (err) {
        if (controller.signal.aborted || (err as Error)?.name === 'AbortError') return
        setProfileState({ username, status: 'error', profile: null })
      }
    })()

    return () => controller.abort()
  }, [username])

  const currentProfileState = profileState?.username === username ? profileState : null
  const status: Status = currentProfileState?.status ?? 'loading'
  const profile = currentProfileState?.profile ?? null

  if (status === 'loading') return <ProfileSkeleton />

  if (status === 'not-found') {
    return <Message title="Member not found" description={`There is no member called “${username}”.`} />
  }

  if (status === 'error' || !profile) {
    return <Message title="Profile unavailable" description="We could not load this profile. Refresh the page to try again." />
  }

  const displayUsername = profile.username
  const fullName = [profile.name, profile.lastName].filter(Boolean).join(' ') || displayUsername || 'Unnamed user'
  const initials = `${profile.name?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
  const time = profile.timezone ? localTime(profile.timezone) : null
  const visibleLinks = LINKS.filter(({ key }) => profile[key])
  const hasExpertise =
    profile.level || profile.skills.length > 0 || profile.interests.length > 0 || profile.tools.length > 0

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      {/* Identity */}
      <Card>
        <CardContent className="flex flex-col items-center gap-5 pt-6 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar className="size-24">
            <AvatarImage
              src={profile.imageUrl ? `${API_URL}/avatar/${profile.imageUrl}` : undefined}
              alt={`${fullName}'s profile photo`}
            />
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-2xl font-semibold tracking-tight">{fullName}</h1>
                {profile.level && <Badge>{LEVEL_LABELS[profile.level]}</Badge>}
              </div>
              {displayUsername && <p className="text-sm text-muted-foreground">@{displayUsername}</p>}
              {profile.headline && <p className="text-muted-foreground">{profile.headline}</p>}
            </div>

            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground sm:justify-start">
              {profile.country && (
                <li className="flex items-center gap-1.5">
                  <MapPin className="size-4" />
                  {profile.country}
                </li>
              )}
              {profile.timezone && (
                <li className="flex items-center gap-1.5">
                  <Clock className="size-4" />
                  {profile.timezone}
                  {time && <span>({time})</span>}
                </li>
              )}
            </ul>
          </div>

          <InviteFeat targetUserId={profile.id_user} />
        </CardContent>
      </Card>

      {/* About */}
      {profile.bio && (
        <Card>
          <CardHeader>
            <CardTitle>About</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio}</p>
          </CardContent>
        </Card>
      )}

      {/* Expertise */}
      {hasExpertise && (
        <Card>
          <CardHeader>
            <CardTitle>Expertise</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <TagGroup title="Skills" items={profile.skills} />
            <TagGroup title="Interests" items={profile.interests} />
            <TagGroup title="Tools" items={profile.tools} />
          </CardContent>
        </Card>
      )}

      {/* Links */}
      {visibleLinks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Links</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-2">
              {visibleLinks.map(({ key, label }) => {
                const value = profile[key] as string
                const href = safeHref(value)
                return (
                  <li key={key} className="flex flex-col gap-0.5 text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 truncate font-medium hover:underline"
                      >
                        <span className="truncate">{value}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="truncate font-medium">{value}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}
      <ProfilePosts authorId={profile.id_user} />
    </main>
  )
}