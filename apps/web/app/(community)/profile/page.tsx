'use client'

import { useEffect, useState } from 'react'
import { Clock, ExternalLink, Mail, MapPin } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { API_URL } from '@/lib/api'
import { ProfilePosts } from '@/components/profile-posts'
import { apiFetch } from '@/lib/api-client'
/* ------------------------------------------------------------------ */
/* Types and static config (same fields as the settings page)          */
/* ------------------------------------------------------------------ */
type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'

type LinkKey = 'github' | 'twitter' | 'linkedin' | 'website' | 'blog' | 'discord' | 'hackthebox' | 'tryhackme' | 'ctftime'

type Profile = {
  id_user: string | null
  imageUrl: string | null
  name: string | null
  lastName: string | null
  email: string | null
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

const PROFILE_URL = `${API_URL}/profile/me`

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
// this function take v unknown type od data and strip spaces and check if it valid return if not return null 
function str(v: unknown) {
  if (typeof v !== 'string') return null
  const trimmed = v.trim()
  if (trimmed === '') return null
  return trimmed
}

function list(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  const result: string[] = []
  for (const item of v) {
    if (typeof item === 'string') result.push(item)
  }
  return result
}

function normalize(data: Record<string, unknown>): Profile {
  const level = str(data.level)
  return {
    id_user: str(data.id_user),
    imageUrl: str(data.imageUrl),
    name: str(data.name),
    lastName: str(data.lastName),
    email: str(data.email),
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

/* ------------------------------------------------------------------ */
/* Small display pieces                                                */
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await apiFetch(PROFILE_URL, { credentials: 'include' })
        if (!res.ok) throw new Error()
        const data = normalize(await res.json())
        if (!cancelled) setProfile(data)
      } catch {
        if (!cancelled) setFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  if (loading) return <ProfileSkeleton />

  if (failed || !profile) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Profile unavailable</CardTitle>
            <CardDescription>We could not load your profile. Refresh the page to try again.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    )
  }

  let fullName = 'Unnamed user'
  if (profile.name && profile.lastName) fullName = `${profile.name} ${profile.lastName}`
  else if (profile.name) fullName = profile.name
  else if (profile.lastName) fullName = profile.lastName

  const first = profile.name ? profile.name[0] : ''
  const last = profile.lastName ? profile.lastName[0] : ''
  const initials = (first + last).toUpperCase() || '?'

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
              {profile.email && (
                <li className="flex items-center gap-1.5">
                  <Mail className="size-4" />
                  {profile.email}
                </li>
              )}
            </ul>
          </div>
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
      <ProfilePosts authorId={profile.id_user} canManage />
    </main>
  )
}