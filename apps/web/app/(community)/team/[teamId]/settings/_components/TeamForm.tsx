'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

import { apiFetch } from '@/lib/api-client'
import { API_URL } from '@/lib/api'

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

import InputImage from '@/components/inputImage'
import SpecializationMultiSelect from '../../../components/checkboxChoices' // adjust path
import CountrySelect from '../../../components/countrySelection' // adjust path
import SelectOption from '../../../components/selectOptions' // adjust path

import {
  buildPayload,
  LINK_FIELDS,
  slugify,
  validate,
  type FormErrors,
  type FormValues,
  type TextField,
} from '../_lib/teamForm'

const MAX_IMAGE_SIZE_MB = 5
type ImageStatus = 'idle' | 'uploading' | 'done' | 'error'

// Label + input + error text.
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

type Props = {
  title: string
  description?: string
  submitLabel: string
  initialValues: FormValues
  // Receives the cleaned payload. Throw an Error to show it in the form.
  onSubmit: (payload: ReturnType<typeof buildPayload>) => Promise<void>
  onCancel?: () => void
}

// One form used by both "Create team" and "Team settings".
export default function TeamForm(props: Props) {
  const { title, description, submitLabel, initialValues, onSubmit, onCancel } = props

  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [imageStatus, setImageStatus] = useState<ImageStatus>('idle')
  const [imageError, setImageError] = useState<string | null>(null)

  // Editing an existing team: keep its slug (it is part of the URL).
  const [slugEdited, setSlugEdited] = useState(Boolean(initialValues.slug))

  function setField(field: string, value: any) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (serverError) setServerError(null)
  }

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

    const validationErrors = validate(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await onSubmit(buildPayload(values))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.'
      if (message.toLowerCase().includes('slug')) {
        setErrors((prev) => ({ ...prev, slug: message }))
        document.getElementById('slug')?.focus()
      }
      setServerError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-6">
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
            hint="Used in the team URL."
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
            <p className="text-right text-xs text-muted-foreground">{values.bio.length}/2000</p>
          </Field>

          <Separator />

          <div className="space-y-2">
            <SpecializationMultiSelect setArray={setField} />
            {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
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
              {errors.country && <p className="text-sm text-destructive">{errors.country}</p>}
            </div>
          </div>

          <SelectOption func={setField} />

          <Separator />

          <div className="grid gap-6 sm:grid-cols-2">
            {LINK_FIELDS.map((link) => (
              <Field key={link.name} label={link.label} htmlFor={link.name} error={errors[link.name]}>
                <Input {...bind(link.name)} type="url" placeholder={link.placeholder} />
              </Field>
            ))}
          </div>

          <Separator />

          <div className="space-y-2">
            <InputImage
              placeHolder="put image"
              previewUrl={values.imageUrl ? `${API_URL}/avatar/${values.imageUrl}` : undefined}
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
            {imageError && <p className="text-sm text-destructive">{imageError || "error in image upload"}</p>}
          </div>

          {serverError && (
            <Alert variant="destructive">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="mt-6 flex justify-end gap-2">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting || imageStatus === 'uploading'}>
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            {submitLabel}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
