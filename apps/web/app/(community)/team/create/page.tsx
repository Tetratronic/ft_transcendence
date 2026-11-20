'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

import { apiFetch } from '@/lib/api-client'

// shadcn/ui components
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'

// your own components (unchanged)
import InputImage from '@/components/inputImage'
import SpecializationMultiSelect from '../components/checkboxChoices'
import CountrySelect from '../components/countrySelection'
import SelectOption from '../components/selectOptions'

/* ------------------------------------------------------------------
 * Types and initial values
 * ------------------------------------------------------------------ */

interface FormValues {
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

type TextField =
  | 'tagline'
  | 'bio'
  | 'requirement'
  | 'ranking'
  | 'website'
  | 'github'
  | 'discord'
  | 'ctftimeUrl'

// One optional error message per field.
type FormErrors = Partial<Record<keyof FormValues, string>>

type ImageStatus = 'idle' | 'uploading' | 'done' | 'error'

const INITIAL_VALUES: FormValues = {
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

// The four link inputs are identical, so we render them from this list.
const LINK_FIELDS = [
  { name: 'website', label: 'Website', placeholder: 'https://example.com' },
  { name: 'github', label: 'GitHub', placeholder: 'https://github.com/your-team' },
  { name: 'discord', label: 'Discord', placeholder: 'https://discord.gg/your-invite' },
  { name: 'ctftimeUrl', label: 'CTFtime', placeholder: 'https://ctftime.org/team/1234' },
] as const

const MAX_IMAGE_SIZE_MB = 5

/* ------------------------------------------------------------------
 * Validation (mirrors CreateTeamDto on the backend)
 * ------------------------------------------------------------------ */

// Safe trim: anything that isn't a string (like undefined) becomes ''.
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

// Required text with a min/max length.
function checkLength(value: string, min: number, max: number, label: string) {
  if (value.length === 0) return `${label} is required`
  if (value.length < min) return `${label} must be at least ${min} characters`
  if (value.length > max) return `${label} must be at most ${max} characters`
  return undefined
}

// Optional text with only a max length.
function checkMax(value: string, max: number, label: string) {
  if (value.length > max) return `${label} must be at most ${max} characters`
  return undefined
}

// Optional URL: empty is fine, otherwise it must be http(s).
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

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const setError = (field: keyof FormValues, message?: string) => {
    if (message) errors[field] = message
  }

  const name = text(values.name)
  const slug = text(values.slug)
  const country = text(values.country)

  setError('name', checkLength(name, 2, 50, 'Team name'))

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

/* ------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------ */

// "My Cool Team!" -> "my-cool-team"
function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
}

// Empty optional strings become undefined, so JSON.stringify leaves them out.
const emptyToUndefined = (value: unknown) => text(value) || undefined

// Trim everything and drop empty optional fields before sending.
function buildPayload(values: FormValues) {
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

// The backend (class-validator) may return message as a string or an array.
function getServerMessage(json: unknown): string {
  const message = (json as { message?: unknown } | null)?.message
  if (Array.isArray(message)) return message.join(', ')
  if (typeof message === 'string') return message
  return 'Could not create the team.'
}

// Label + input + error text, so we don't repeat this markup for every field.
function Field(props: {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  const { label, htmlFor, required, error, hint, children } = props
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------ */

export default function CreateTeamPage() {
  const router = useRouter()

  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [imageStatus, setImageStatus] = useState<ImageStatus>('idle')
  const [imageError, setImageError] = useState<string | null>(null)

  // Once the user edits the slug by hand, stop auto-filling it from the name.
  const [slugEdited, setSlugEdited] = useState(false)

  // Update one field and clear its error message.
  // (`any` so your child components can keep calling it as func(field, value).)
  function setField(field: string, value: any) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (serverError) setServerError(null)
  }

  // Props shared by the plain text inputs and textareas.
  function bind(field: TextField) {
    return {
      id: field,
      value: values[field],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setField(field, e.target.value),
      'aria-invalid': Boolean(errors[field]),
    }
  }

  function handleNameChange(value: string) {
    setField('name', value)
    if (!slugEdited) setField('slug', slugify(value))
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true)
    setField('slug', value.toLowerCase())
  }

  async function uploadImage(file: File) {
    setImageError(null)

  
    // Check the file before uploading it.
    if (!file.type.startsWith('image/')) {
      setImageStatus('error')
      setImageError('Please choose an image file')
      return
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setImageStatus('error')
      setImageError(`Image must be smaller than ${MAX_IMAGE_SIZE_MB} MB`)
      return
    }

    setImageStatus('uploading')
    const form = new FormData()
    form.append('image', file)

    try {
      const response = await apiFetch('/avatar/upload', { method: 'POST', body: form })
      if (!response.ok) throw new Error('Upload failed')

      const json = await response.json()
    
      setField('imageUrl', json.url ?? '')
      setImageStatus('done')
    } catch {
      setImageStatus('error')
      setImageError('Upload failed, please try again')
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setServerError(null)

    // 1. Validate on the client first.
    const validationErrors = validate(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    // 2. Send the cleaned data.
    setIsSubmitting(true)
    try {
      const response = await apiFetch('/team/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(values)),
      })
      const json = await response.json().catch(() => null)

      if (!response.ok) {
        const message = getServerMessage(json)
        if (message.toLowerCase().includes('slug')) {
          setErrors((prev) => ({ ...prev, slug: message }))
          document.getElementById('slug')?.focus()
        }
        setServerError(message)
        return
      }
      router.push('/team')
    } catch (err) {
      setServerError(
        err instanceof Error && err.message ? err.message : 'Could not create the team.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex justify-center p-4 sm:p-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Create a team</CardTitle>
          <CardDescription>Fields marked with * are required.</CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-6">
            {/* ---------- Basic info ---------- */}
            <Field label="Team name" htmlFor="name" required error={errors.name}>
              <Input
                id="name"
                value={values.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Team name"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>

            <Field
              label="Slug"
              htmlFor="slug"
              required
              error={errors.slug}
              hint="Used in the team URL. Filled in from the name, but you can edit it."
            >
              <Input
                id="slug"
                value={values.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="my-team"
                aria-invalid={Boolean(errors.slug)}
              />
            </Field>

            <Field label="Tagline" htmlFor="tagline" error={errors.tagline}>
              <Input {...bind('tagline')} placeholder="A short one-line description" />
            </Field>

            <Field label="Bio" htmlFor="bio" required error={errors.bio}>
              <Textarea {...bind('bio')} rows={5} placeholder="Tell people about your team" />
              <p className="text-right text-xs text-muted-foreground">
                {values.bio.length}/2000
              </p>
            </Field>

            <Separator />

            {/* ---------- Team details ---------- */}
            <div className="space-y-2">
            
              <SpecializationMultiSelect setArray={setField} />
              {errors.category && (
                <p className="text-sm text-destructive">{errors.category}</p>
              )}
            </div>

            <Field label="Requirements to join" htmlFor="requirement" error={errors.requirement}>
              <Textarea
                {...bind('requirement')}
                rows={3}
                placeholder="What do you expect from new members?"
              />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="CTF ranking" htmlFor="ranking" error={errors.ranking}>
                <Input {...bind('ranking')} placeholder="e.g. Top 50 on CTFtime" />
              </Field>

              <div className="space-y-2">
           
                <CountrySelect func={setField} country={values.country} />
                {errors.country && (
                  <p className="text-sm text-destructive">{errors.country}</p>
                )}
              </div>
            </div>

            <SelectOption func={setField} />

            <Separator />

            {/* ---------- Links ---------- */}
            <div className="grid gap-6 sm:grid-cols-2">
              {LINK_FIELDS.map((link) => (
                <Field
                  key={link.name}
                  label={link.label}
                  htmlFor={link.name}
                  error={errors[link.name]}
                >
                  <Input {...bind(link.name)} type="url" placeholder={link.placeholder} />
                </Field>
              ))}
            </div>

            <Separator />

            {/* ---------- Image ---------- */}
            <div className="space-y-2">
              <InputImage
                placeHolder="put image"
                textContent="Team image"
                id="image"
                onFileSelect={uploadImage}
                forH=""
              />
              {imageStatus === 'uploading' && (
                <p className="text-sm text-muted-foreground">Uploading...</p>
              )}
              {imageStatus === 'done' && (
                <p className="text-sm text-green-600">✓ Photo uploaded successfully</p>
              )}
              {imageError && <p className="text-sm text-destructive">{imageError}</p>}
            </div>

            {serverError && (
              <Alert variant="destructive">
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}
          </CardContent>

          <CardFooter className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || imageStatus === 'uploading'}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Create Team
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}