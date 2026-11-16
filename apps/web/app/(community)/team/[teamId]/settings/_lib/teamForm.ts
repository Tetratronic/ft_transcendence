import type { Team } from './types'

/* ------------------------------------------------------------------
 * Form types, validation and helpers shared by Create and Settings.
 * (Moved out of the create page unchanged, plus teamToFormValues.)
 * ------------------------------------------------------------------ */

export interface FormValues {
  name: string
  slug: string
  tagline: string
  bio: string
  requirement: string
  ranking: string
  country: string
  category: string[]
  website: string
  github: string
  discord: string
  ctftimeUrl: string
  imageUrl: string
  status: boolean
}

export type TextField =
  | 'tagline'
  | 'bio'
  | 'requirement'
  | 'ranking'
  | 'website'
  | 'github'
  | 'discord'
  | 'ctftimeUrl'

export type FormErrors = Partial<Record<keyof FormValues, string>>

export const EMPTY_VALUES: FormValues = {
  name: '',
  slug: '',
  tagline: '',
  bio: '',
  requirement: '',
  ranking: '',
  country: '',
  category: [],
  website: '',
  github: '',
  discord: '',
  ctftimeUrl: '',
  imageUrl: '',
  status: false,
}

export const LINK_FIELDS = [
  { name: 'website', label: 'Website', placeholder: 'https://example.com' },
  { name: 'github', label: 'GitHub', placeholder: 'https://github.com/your-team' },
  { name: 'discord', label: 'Discord', placeholder: 'https://discord.gg/your-invite' },
  { name: 'ctftimeUrl', label: 'CTFtime', placeholder: 'https://ctftime.org/team/1234' },
] as const

// Turn a team from the API into form values (null -> '').
export function teamToFormValues(team: Team): FormValues {
  return {
    name: team.name ?? '',
    slug: team.slug ?? '',
    tagline: team.tagline ?? '',
    bio: team.bio ?? '',
    requirement: team.requirement ?? '',
    ranking: team.ranking ?? '',
    country: team.country ?? '',
    category: team.category ?? [],
    website: team.website ?? '',
    github: team.github ?? '',
    discord: team.discord ?? '',
    ctftimeUrl: team.ctftimeUrl ?? '',
    imageUrl: team.imageUrl ?? '',
    status: team.status ?? false,
  }
}

/* ---------- validation ---------- */

export function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function checkLength(value: string, min: number, max: number, label: string) {
  if (value.length === 0) return `${label} is required`
  if (value.length < min) return `${label} must be at least ${min} characters`
  if (value.length > max) return `${label} must be at most ${max} characters`
  return undefined
}

function checkMax(value: string, max: number, label: string) {
  if (value.length > max) return `${label} must be at most ${max} characters`
  return undefined
}

function checkUrl(value: string, label: string) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return `${label} must start with http:// or https://`
    }
    return undefined
  } catch {
    return `${label} must be a valid URL, e.g. https://example.com`
  }
}

export function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const setError = (field: keyof FormValues, message?: string) => {
    if (message) errors[field] = message
  }

  const slug = text(values.slug)
  const country = text(values.country)

  setError('name', checkLength(text(values.name), 2, 50, 'Team name'))
  setError('slug', checkLength(slug, 2, 50, 'Slug'))
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    setError('slug', 'Slug can only use lowercase letters, numbers and single hyphens')
  }
  setError('bio', checkLength(text(values.bio), 1, 2000, 'Bio'))
  setError('tagline', checkMax(text(values.tagline), 160, 'Tagline'))
  setError('requirement', checkMax(text(values.requirement), 1000, 'Requirements'))
  setError('ranking', checkMax(text(values.ranking), 50, 'Ranking'))

  if (country && (country.length < 2 || country.length > 56)) {
    setError('country', 'Country must be between 2 and 56 characters')
  }

  const categoryCount = Array.isArray(values.category) ? values.category.length : 0
  if (categoryCount < 1) setError('category', 'Pick at least one specialization')
  if (categoryCount > 10) setError('category', 'Pick at most 10 specializations')

  setError('website', checkUrl(text(values.website), 'Website'))
  setError('github', checkUrl(text(values.github), 'GitHub link'))
  setError('discord', checkUrl(text(values.discord), 'Discord link'))
  setError('ctftimeUrl', checkUrl(text(values.ctftimeUrl), 'CTFtime link'))

  return errors
}

/* ---------- helpers ---------- */

// "My Cool Team!" -> "my-cool-team"
export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
}

const emptyToUndefined = (value: unknown) => text(value) || undefined

// Trim everything and drop empty optional fields before sending.
export function buildPayload(values: FormValues) {
  return {
    name: text(values.name),
    slug: text(values.slug),
    bio: text(values.bio),
    category: Array.isArray(values.category) ? values.category : [],
    tagline: emptyToUndefined(values.tagline),
    requirement: emptyToUndefined(values.requirement),
    ranking: emptyToUndefined(values.ranking),
    country: emptyToUndefined(values.country),
    website: emptyToUndefined(values.website),
    github: emptyToUndefined(values.github),
    discord: emptyToUndefined(values.discord),
    ctftimeUrl: emptyToUndefined(values.ctftimeUrl),
    imageUrl: emptyToUndefined(values.imageUrl),
    status: values.status,
  }
}
