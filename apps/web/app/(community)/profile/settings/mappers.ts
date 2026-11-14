import { User } from '@/lib/users'
import {  EMPTY, type Form } from './config'
import { userEmpty } from './config';
import { Empty } from '@/components/ui/empty'

/**
 * Server -> form.
 * Start from EMPTY, then copy over only the values that have the right type.
 * Anything missing or null from the database stays as '' (or []).
 */
export function formApiUser(data: Record<string, unknown>): User {
  const user: Record<string, unknown> = { ...userEmpty }
  console.log(data)
  for (const key of Object.keys(userEmpty)) {
    const value = data[key]
    const defaultValue = (userEmpty as Record<string, unknown>)[key]

    if (Array.isArray(defaultValue)) {
      user[key] = Array.isArray(value) ? value : []
    } else if (typeof value === typeof defaultValue) {
      user[key] = value
    }
  }

  return user as User
}
export function fromApi(data: Record<string, unknown>): Form {
  const form: Record<string, unknown> = { ...EMPTY }

  for (const key of Object.keys(EMPTY)) {
    const value = data[key]
    const fieldIsList = Array.isArray((EMPTY as Record<string, unknown>)[key])

    if (fieldIsList) {
      form[key] = Array.isArray(value) ? value : []
    } else if (typeof value === 'string') {
      form[key] = value
    }
  }

  return form as Form
}

/**
 * Form -> server.
 * Text is trimmed, and empty text becomes null so the database stores "nothing".
 * The image is left out because it is changed through the upload endpoint only.
 */

export function toApi(form: Form) {
  const body: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(form)) {
    if (key === 'imageUrl') continue

    if (typeof value === 'string' && key !== 'level') {
      body[key] = value.trim() || null
    } else {
      body[key] = value
    }
  }

  return body
}