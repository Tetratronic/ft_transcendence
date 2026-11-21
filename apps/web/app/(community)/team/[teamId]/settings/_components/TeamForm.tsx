'use client'

import { useRef, useState } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'

import { apiFetch } from '@/lib/api-client'
import { API_URL } from '@/lib/api'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
  onDeleteImage?: () => Promise<void>
  onCancel?: () => void
}

// One form used by both "Create team" and "Team settings".
export default function TeamForm(props: Props) {
  const { title, description, submitLabel, initialValues, onSubmit, onDeleteImage, onCancel } = props

  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [imageStatus, setImageStatus] = useState<ImageStatus>('idle')
  const [deletingImage, setDeletingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  // Editing an existing team: keep its slug (it is part of the URL).
  const [slugEdited, setSlugEdited] = useState(Boolean(initialValues.slug))

  function setField(field: string, value: any) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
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

  function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void uploadImage(file)
  }

  async function handleDeleteImage() {
    if (!values.imageUrl || deletingImage) return
    setImageError(null)
    setDeletingImage(true)
    try {
      if (onDeleteImage) await onDeleteImage()
      setField('imageUrl', '')
      setImageStatus('idle')
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not delete the image.')
    } finally {
      setDeletingImage(false)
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
      setServerError(err instanceof Error ? err.message : 'Something went wrong.')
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

          <div className="space-y-3">
            <Label>Team photo</Label>
            <div className="flex items-center gap-4">
              <Avatar className="size-20">
                <AvatarImage
                  src={values.imageUrl ? `${API_URL}/avatar/${values.imageUrl}` : undefined}
                  alt={values.name ? `${values.name} photo` : 'Team photo'}
                />
                <AvatarFallback>
                  {values.name.trim().slice(0, 2).toUpperCase() || 'TM'}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-2">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChosen}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={imageStatus === 'uploading' || deletingImage}
                    onClick={() => fileInput.current?.click()}
                  >
                    {imageStatus === 'uploading' ? <Loader2 className="animate-spin" /> : <Upload />}
                    {imageStatus === 'uploading'
                      ? 'Uploading…'
                      : values.imageUrl
                        ? 'Replace photo'
                        : 'Upload photo'}
                  </Button>
                  {values.imageUrl && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={imageStatus === 'uploading' || deletingImage}
                      onClick={() => void handleDeleteImage()}
                    >
                      {deletingImage ? <Loader2 className="animate-spin" /> : <Trash2 />}
                      {deletingImage ? 'Deleting…' : 'Delete photo'}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, or WebP. {MAX_IMAGE_SIZE_MB} MB maximum.
                </p>
              </div>
            </div>
            {imageStatus === 'done' && (
              <p className="text-sm text-green-600">Photo uploaded. Save changes to apply it.</p>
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
