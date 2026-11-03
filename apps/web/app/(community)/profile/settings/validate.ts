import { LIMITS, LINKS, type Errors, type Form, type TagKey } from './config'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// http(s) only, and the host must contain a dot ("https://d" is rejected).
function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:'
    return isHttp && url.hostname.includes('.')
  } catch {
    return false
  }
}

// Plain text fields that only have a maximum length.
const TEXT_FIELDS = [
  ['name', LIMITS.name],
  ['lastName', LIMITS.lastName],
  ['headline', LIMITS.headline],
  ['bio', LIMITS.bio],
  ['country', LIMITS.country],
  ['timezone', LIMITS.timezone],
  ['discord', LIMITS.handle],
] as const

const TAG_FIELDS: TagKey[] = ['skills', 'interests', 'tools']

export function validate(form: Form): Errors {
  const errors: Errors = {}

  // 1. Plain text: maximum length
  for (const [key, max] of TEXT_FIELDS) {
    if (form[key].trim().length > max) {
      errors[key] = `Maximum ${max} characters.`
    }
  }

  // 2. Email: optional, but must look valid if filled in
  const email = form.email.trim()
  if (email.length > LIMITS.email) {
    errors.email = `Maximum ${LIMITS.email} characters.`
  } else if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address, like you@example.com.'
  }

  // 3. Links: optional, but must be full URLs (Discord is a handle, so skip it)
  for (const { key } of LINKS) {
    if (key === 'discord') continue

    const value = form[key].trim()
    if (!value) continue

    if (value.length > LIMITS.link) {
      errors[key] = `Maximum ${LIMITS.link} characters.`
    } else if (!isHttpUrl(value)) {
      errors[key] = 'Enter a full URL, like https://example.com/you'
    }
  }

  // 4. Tags: not too many, and none too long
  for (const key of TAG_FIELDS) {
    const tags = form[key]
    const hasTooLongTag = tags.some((tag) => tag.length > LIMITS.tagLength)

    if (tags.length > LIMITS.tags) {
      errors[key] = `Maximum ${LIMITS.tags} tags.`
    } else if (hasTooLongTag) {
      errors[key] = `Each tag can be at most ${LIMITS.tagLength} characters.`
    }
  }

  return errors
}