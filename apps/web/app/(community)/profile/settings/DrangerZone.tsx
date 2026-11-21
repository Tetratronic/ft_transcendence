'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'


import type { User } from "@/lib/users"
import { apiFetch } from '@/lib/api-client'
import { toast } from 'sonner'

type Props = {
  Profile: User
}

export default function DangerZone({ Profile }: Props) {
  const router = useRouter()
  const [confirmName, setConfirmName] = useState('')
  const [error, setError] = useState<string | null>(null)
 
  async function deleteProfile() {
    setError(null)
    try {
      const response = await apiFetch('/profile/me', { method: 'DELETE' })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(typeof body?.message === 'string' ? body.message : 'Could not delete your account.')
      }
      toast.success('Account deleted.')
      router.push('/login')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete your account.'
      toast.error(message)
      setError(message)
    }
  }
  
  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-destructive">Danger zone</CardTitle>
        <CardDescription>Deleting the Profile cannot be undone.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <AlertDialog onOpenChange={() => setConfirmName('')}>
          <AlertDialogTrigger >
            <Button variant="destructive">Delete Profile</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {Profile.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Type <strong>{Profile.name}</strong> to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction disabled={confirmName !==  Profile.name } onClick={deleteProfile}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}