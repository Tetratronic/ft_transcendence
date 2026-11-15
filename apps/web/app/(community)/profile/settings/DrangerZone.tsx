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
import { API_URL } from '@/lib/api'
import { profile } from 'console'

type Props = {
  Profile: User
}

// Owner only: delete the team.
export default function DangerZone({ Profile }: Props) {
  const router = useRouter()
  const [confirmName, setConfirmName] = useState('')
  const [error, setError] = useState<string | null>(null)
  console.log(Profile);
  async function deleteTeam() {
    setError(null)
    try {
      await fetch(`${API_URL}/profile/me`,{
        method: "delete",
        credentials: "include" 

      }) ;
      router.push('/login')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the team.')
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
              <AlertDialogAction disabled={confirmName !==  Profile.name } onClick={deleteTeam}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}