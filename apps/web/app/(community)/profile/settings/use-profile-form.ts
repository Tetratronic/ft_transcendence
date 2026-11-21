'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import {
  ALLOWED_IMAGE_TYPES, API, EMPTY, IMAGE_MAX_BYTES, UPDATE_METHOD, userEmpty, type Form,
} from './config'
import { formApiUser, fromApi, toApi } from './mappers'
import { validate } from './validate'
import { User } from '@/lib/users'
import { apiFetch } from '@/lib/api-client'

/**
 * Everything about the form's data lives here: loading, editing, saving, uploading.
 * The page component only has to display it.
 */
export function useProfileForm() {
  const [user, setUser] = useState<User>(userEmpty);
  const [form, setForm] = useState<Form>(EMPTY)       // what the user sees now
  const [initial, setInitial] = useState<Form>(EMPTY) // what is saved on the server
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingPhoto, setDeletingPhoto] = useState(false)

  /* ---------- Derived values ---------- */
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) // unsaved changes?
  const errors = useMemo(() => validate(form), [form])
  const errorCount = Object.keys(errors).length
  console.log(errorCount, "error count ");
  const hasErrors = errorCount > 0

  /* ---------- Editing ---------- */
  // set('name', 'Sara') changes one field and keeps the others.
  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function discard() {
    setForm(initial)
  }

  /* ---------- Load once when the page opens ---------- */
  useEffect(() => {
    let cancelled = false // stops us from updating state after leaving the page

    async function load() {
      try {
        const res = await fetch(API.getProfile, { credentials: 'include' })
        if (!res.ok) throw new Error()
        const json  = await res.json();
        const data = fromApi(json)
        const U = formApiUser(json);
        if (cancelled) return
        setUser(U);
        setForm(data)
        setInitial(data)
      } catch {
        if (!cancelled) toast.error('Could not load your profile. Refresh to try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  /* ---------- Save ---------- */
  async function save() {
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
        const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message
        throw new Error(message || 'Could not save your profile.')
      }

      const saved = fromApi(await res.json().catch(() => ({ ...form })))
      const next = { ...saved, imageUrl: form.imageUrl } // image is handled by upload
      setForm(next)
      setInitial(next)
      toast.success('Profile saved')
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  /* ---------- Upload photo ---------- */
  async function uploadPhoto(file: File) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Use a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > IMAGE_MAX_BYTES) {
      toast.error('The image must be 2 MB or smaller.')
      return
    }

    setUploading(true)
    try {
      const body = new FormData()
      body.append('image', file)

      const res = await fetch(API.uploadImage, { method: 'POST', credentials: 'include', body })
      if (!res.ok) throw new Error()

      const { imageUrl } = await res.json()
      if (!imageUrl) throw new Error('Missing image URL')
      set('imageUrl', imageUrl)
      setInitial((current) => ({ ...current, imageUrl })) // already saved on the server
      toast.success('Photo updated')
    } catch {
      toast.error('Could not upload the photo.')
    } finally {
      setUploading(false)
    }
  }

  /* ---------- Delete photo ---------- */
  async function deletePhoto() {
    if (!form.imageUrl || deletingPhoto) return
    setDeletingPhoto(true)
    try {
      const res = await apiFetch('/avatar/me', { method: 'DELETE' })
      if (!res.ok) throw new Error()

      set('imageUrl', '')
      setInitial((current) => ({ ...current, imageUrl: '' }))
      toast.success('Photo deleted')
    } catch {
      toast.error('Could not delete the photo.')
    } finally {
      setDeletingPhoto(false)
    }
  }

  return {
    form, set, discard,
    errors, errorCount, hasErrors,
    dirty, loading, saving, uploading, deletingPhoto,
    save, uploadPhoto, deletePhoto, user
  }
}