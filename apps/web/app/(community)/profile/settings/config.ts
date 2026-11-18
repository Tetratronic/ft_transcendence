import { API_URL } from '@/lib/api'
import { User } from '@/lib/users'

/* ---------- Endpoints ---------- */
export const API = {
  getProfile: `${API_URL}/profile/me`,
  updateProfile: `${API_URL}/profile/me`,
  uploadImage: `${API_URL}/avatar`,
}
export const UPDATE_METHOD = 'PATCH' // change to 'PUT' if your backend expects it

/* ---------- Types ---------- */
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'

export type LinkKey =
  | 'github' | 'twitter' | 'linkedin' | 'website' | 'blog'
  | 'discord' | 'hackthebox' | 'tryhackme' | 'ctftime'

export type TagKey = 'skills' | 'interests' | 'tools'

export type Form = {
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

// Example: { email: 'Enter a valid email address.' }
export type Errors = Partial<Record<keyof Form, string>>

/* ---------- Static lists ---------- */
export const LEVELS: { value: Level; label: string }[] = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
]

export const LINKS: { key: LinkKey; label: string; placeholder: string }[] = [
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

/* ---------- Defaults and limits ---------- */
export const userEmpty : User = {
  imageUrl: '', name: '', lastName: '', id: '' , country: '' 

}
export const EMPTY: Form = {
  imageUrl: '', name: '', lastName: '', email: '', headline: '', bio: '', country: '', timezone: '',
  skills: [], interests: [], tools: [], level: 'BEGINNER',
  github: '', twitter: '', linkedin: '', website: '', blog: '', discord: '',
  hackthebox: '', tryhackme: '', ctftime: '',
}

export const BIO_MAX = 500
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024 // 2 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Keep these in sync with UpdateProfileDto on the backend.
export const LIMITS = {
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