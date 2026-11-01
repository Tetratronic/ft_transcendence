'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Upload, X } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { API_URL } from '@/lib/api'

/* ------------------------------------------------------------------ */
/* 1. Endpoints                                                        */
/* ------------------------------------------------------------------ */
const API = {
  getProfile: `${API_URL}/profile/me`, // GET   -> userProfile object
  updateProfile: `${API_URL}/profile/me`, // PATCH -> JSON body (see `save`), returns updated profile
  uploadImage: `${API_URL}/avatar`, // POST  -> FormData { image }, returns { imageUrl: string }
}
const UPDATE_METHOD = 'PATCH' // change to 'PUT' if your backend expects it

/* ------------------------------------------------------------------ */
/* 2. Types and static config (mirrors the Prisma model)               */
/* ------------------------------------------------------------------ */
type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'

type LinkKey = 'github' | 'twitter' | 'linkedin' | 'website' | 'blog' | 'discord' | 'hackthebox' | 'tryhackme' | 'ctftime'

type Form = {
  imageUrl: string
  name: string
  lastName: string
  email: string
  headline: string
  bio: string
  country: string
  timezone: string
  skills: string[]
  interests: string[]
  tools: string[]
  level: Level
} & Record<LinkKey, string>

type Errors = Partial<Record<keyof Form, string>>

const LEVELS: { value: Level; label: string }[] = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
]

const LINKS: { key: LinkKey; label: string; placeholder: string }[] = [
  { key: 'github', label: 'GitHub', placeholder: 'https://github.com/username' },
  { key: 'twitter', label: 'X / Twitter', placeholder: 'https://x.com/username' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
  { key: 'website', label: 'Website', placeholder: 'https://example.com' },
  { key: 'blog', label: 'Blog', placeholder: 'https://blog.example.com' },
  { key: 'discord', label: 'Discord', placeholder: 'username' },
  { key: 'hackthebox', label: 'Hack The Box', placeholder: 'https://app.hackthebox.com/users/...' },
  { key: 'tryhackme', label: 'TryHackMe', placeholder: 'https://tryhackme.com/p/username' },
  { key: 'ctftime', label: 'CTFtime', placeholder: 'https://ctftime.org/user/...' },
]

const EMPTY: Form = {
  imageUrl: '', name: '', lastName: '', email: '', headline: '', bio: '', country: '', timezone: '',
  skills: [], interests: [], tools: [], level: 'BEGINNER',
  github: '', twitter: '', linkedin: '', website: '', blog: '', discord: '', hackthebox: '', tryhackme: '', ctftime: '',
}

const BIO_MAX = 500
const IMAGE_MAX_BYTES = 2 * 1024 * 1024

// Keep these limits in sync with UpdateProfileDto on the backend.
const LIMITS = {
  name: 50,
  lastName: 50,
  email: 254,
  headline: 120,
  bio: BIO_MAX,
  country: 100,
  timezone: 100,
  link: 200,
  handle: 100,
  tags: 30,
  tagLength: 40,
}

// null from the database -> '' in the form
function fromApi(data: Record<string, unknown>): Form {
  const next = { ...EMPTY }
  for (const key of Object.keys(EMPTY) as (keyof Form)[]) {
    const value = data[key]
    if (Array.isArray(EMPTY[key])) (next as Record<string, unknown>)[key] = Array.isArray(value) ? value : []
    else if (typeof value === 'string') (next as Record<string, unknown>)[key] = value
  }
  return next
}

// '' in the form -> null for the database
function toApi(form: Form) {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(form) as (keyof Form)[]) {
    const value = form[key]
    out[key] = typeof value === 'string' && key !== 'level' ? value.trim() || null : value
  }
  delete out.imageUrl // changed through the upload endpoint only
  return out
}

/* ------------------------------------------------------------------ */
/* 3. Validation                                                       */
/* ------------------------------------------------------------------ */
// Same idea as class-validator's IsUrl: http(s) and a host with a dot ("https://d" fails).
function isHttpUrl(value: string) {
  try {
    const u = new URL(value)
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.')
  } catch {
    return false
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(form: Form): Errors {
  const e: Errors = {}
  const len = (v: string) => v.trim().length
  const tooLong = (key: keyof Form, max: number) => {
    const v = form[key]
    if (typeof v === 'string' && len(v) > max) e[key] = `Maximum ${max} characters.`
  }

  tooLong('name', LIMITS.name)
  tooLong('lastName', LIMITS.lastName)
  tooLong('headline', LIMITS.headline)
  tooLong('bio', LIMITS.bio)
  tooLong('country', LIMITS.country)
  tooLong('timezone', LIMITS.timezone)
  tooLong('discord', LIMITS.handle)

  const email = form.email.trim()
  if (email) {
    if (email.length > LIMITS.email) e.email = `Maximum ${LIMITS.email} characters.`
    else if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email address, like you@example.com.'
  }

  for (const { key } of LINKS) {
    if (key === 'discord') continue // a handle, not a URL
    const v = form[key].trim()
    if (!v) continue
    if (v.length > LIMITS.link) e[key] = `Maximum ${LIMITS.link} characters.`
    else if (!isHttpUrl(v)) e[key] = 'Enter a full URL, like https://example.com/you'
  }

  for (const key of ['skills', 'interests', 'tools'] as const) {
    if (form[key].length > LIMITS.tags) e[key] = `Maximum ${LIMITS.tags} tags.`
    else if (form[key].some((t) => t.length > LIMITS.tagLength))
      e[key] = `Each tag can be at most ${LIMITS.tagLength} characters.`
  }

  return e
}

/* ------------------------------------------------------------------ */
/* 4. Small reusable pieces                                            */
/* ------------------------------------------------------------------ */
function TagInput({ id, value, onChange, placeholder, invalid }: {
  id: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder: string
  invalid?: boolean
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const tag = draft.trim()
    if (tag && !value.some((v) => v.toLowerCase() === tag.toLowerCase())) onChange([...value, tag])
    setDraft('')
  }

  return (
    <div className="space-y-2">
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          } else if (e.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
      />
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                className="rounded-sm p-0.5 hover:bg-foreground/10"
                onClick={() => onChange(value.filter((t) => t !== tag))}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

function Field({ id, label, hint, error, className, children }: {
  id: string
  label: string
  hint?: React.ReactNode
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`space-y-2 ${className ?? ''}`}>
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Page                                                             */
/* ------------------------------------------------------------------ */
export default function SettingsPage() {
  const [form, setForm] = useState<Form>(EMPTY)
  const [initial, setInitial] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  // Recomputed on every change, so errors appear while the user types.
  const errors = useMemo(() => validate(form), [form])
  const errorCount = Object.keys(errors).length
  const hasErrors = errorCount > 0

  const timezones: string[] =
    (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))

  // Load profile
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(API.getProfile, { credentials: 'include' })
        if (!res.ok) throw new Error()
        const data = fromApi(await res.json())
        if (!cancelled) {
          setForm(data)
          setInitial(data)
        }
      } catch {
        if (!cancelled) toast.error('Could not load your profile. Refresh to try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  // Save profile
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (hasErrors) {
      toast.error('Fix the highlighted fields before saving.')
      return
    }

    setSaving(true)
    try {
      const res = await fetch(API.updateProfile, {
        method: UPDATE_METHOD,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toApi(form)),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        // Nest returns validation errors as an array of strings
        const msg = Array.isArray(body?.message) ? body.message.join('\n') : body?.message
        throw new Error(msg || 'Could not save your profile.')
      }
      const saved = fromApi(await res.json().catch(() => ({ ...form })))
      const next = { ...saved, imageUrl: form.imageUrl }
      setForm(next)
      setInitial(next)
      toast.success('Profile saved')
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  // Upload avatar
  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Use a JPG, PNG, or WebP image.')
    if (file.size > IMAGE_MAX_BYTES) return toast.error('The image must be 2 MB or smaller.')

    setUploading(true)
    try {
      const body = new FormData()
      body.append('image', file)
      const res = await fetch(API.uploadImage, { method: 'POST', credentials: 'include', body })
      if (!res.ok) throw new Error()
      const { imageUrl } = await res.json()
      set('imageUrl', imageUrl)
      setInitial((i) => ({ ...i, imageUrl })) // already saved on the server
      toast.success('Photo updated')
    } catch {
      toast.error('Could not upload the photo.')
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    )
  }

  const initials = `${form.name[0] ?? ''}${form.lastName[0] ?? ''}`.toUpperCase() || '?'

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Profile settings</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This information appears on your public profile.
        </p>
      </header>

      <form onSubmit={save} noValidate className="space-y-6">
        {/* Identity */}
        <Card>
          <CardHeader>
            <CardTitle>Identity</CardTitle>
            <CardDescription>Your photo, name, and a one-line summary.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="size-20">
                <AvatarImage src={form.imageUrl ? `${API_URL}/avatar/${form.imageUrl}` : undefined} alt="Your profile photo" />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="space-y-2">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload} />
                <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                  {uploading ? 'Uploading…' : 'Replace photo'}
                </Button>
                <p className="text-xs text-muted-foreground">JPG, PNG, or WebP. 2 MB maximum.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="name" label="First name" error={errors.name}>
                <Input id="name" autoComplete="given-name" aria-invalid={!!errors.name} value={form.name} onChange={(e) => set('name', e.target.value)} />
              </Field>
              <Field id="lastName" label="Last name" error={errors.lastName}>
                <Input id="lastName" autoComplete="family-name" aria-invalid={!!errors.lastName} value={form.lastName} onChange={(e) => set('lastName', e.target.value)} />
              </Field>
              <Field id="email" label="Email" error={errors.email} className="sm:col-span-2">
                <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} value={form.email} onChange={(e) => set('email', e.target.value)} />
              </Field>
              <Field id="headline" label="Headline" error={errors.headline} className="sm:col-span-2">
                <Input id="headline" placeholder="Web pentester | CTF player" aria-invalid={!!errors.headline} value={form.headline} onChange={(e) => set('headline', e.target.value)} />
              </Field>
              <Field id="bio" label="Bio" hint={`${form.bio.length} / ${BIO_MAX}`} error={errors.bio} className="sm:col-span-2">
                <Textarea
                  id="bio"
                  rows={4}
                  maxLength={BIO_MAX}
                  placeholder="What do you work on? What should people ask you about?"
                  aria-invalid={!!errors.bio}
                  value={form.bio}
                  onChange={(e) => set('bio', e.target.value)}
                />
              </Field>
              <Field id="country" label="Country" error={errors.country}>
                <Input id="country" autoComplete="country-name" placeholder="Morocco" aria-invalid={!!errors.country} value={form.country} onChange={(e) => set('country', e.target.value)} />
              </Field>
              <Field id="timezone" label="Timezone" error={errors.timezone}>
                <div className="flex gap-2">
                  <Select value={form.timezone} onValueChange={(v) => set('timezone', v)}>
                    <SelectTrigger id="timezone" className="w-full" aria-invalid={!!errors.timezone}>
                      <SelectValue placeholder="Select a timezone" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {timezones.map((tz) => (
                        <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button type="button" variant="outline" onClick={() => set('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone)}>
                    Detect
                  </Button>
                </div>
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* Expertise */}
        <Card>
          <CardHeader>
            <CardTitle>Expertise</CardTitle>
            <CardDescription>Press Enter or comma to add a tag.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <Field id="level" label="Level">
              <Select value={form.level} onValueChange={(v) => set('level', v as Level)}>
                <SelectTrigger id="level" className="w-full sm:w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="skills" label="Skills" error={errors.skills}>
              <TagInput id="skills" value={form.skills} invalid={!!errors.skills} onChange={(v) => set('skills', v)} placeholder="web, reverse engineering, OSINT" />
            </Field>
            <Field id="interests" label="Interests" error={errors.interests}>
              <TagInput id="interests" value={form.interests} invalid={!!errors.interests} onChange={(v) => set('interests', v)} placeholder="red team, bug bounty, hardware" />
            </Field>
            <Field id="tools" label="Tools" error={errors.tools}>
              <TagInput id="tools" value={form.tools} invalid={!!errors.tools} onChange={(v) => set('tools', v)} placeholder="Burp Suite, Ghidra, Nmap" />
            </Field>
          </CardContent>
        </Card>

        {/* Links */}
        <Card>
          <CardHeader>
            <CardTitle>Links</CardTitle>
            <CardDescription>Where people can find you and your work. Leave blank to hide.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {LINKS.map(({ key, label, placeholder }) => (
              <Field key={key} id={key} label={label} error={errors[key]}>
                <Input id={key} value={form[key]} placeholder={placeholder} aria-invalid={!!errors[key]} onChange={(e) => set(key, e.target.value)} />
              </Field>
            ))}
          </CardContent>
        </Card>

        {/* Save bar */}
        <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-lg border bg-background/90 p-3 shadow-lg backdrop-blur">
          <p className={`text-sm ${hasErrors ? 'text-destructive' : 'text-muted-foreground'}`}>
            {hasErrors
              ? `Fix ${errorCount} ${errorCount === 1 ? 'error' : 'errors'} to save.`
              : dirty
                ? 'You have unsaved changes.'
                : 'All changes saved.'}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" disabled={!dirty || saving} onClick={() => setForm(initial)}>
              Discard
            </Button>
            <Button type="submit" disabled={!dirty || saving || hasErrors}>
              {saving && <Loader2 className="animate-spin" />}
              Save changes
            </Button>
          </div>
        </div>
      </form>
    </main>
  )
}