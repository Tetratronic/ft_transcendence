"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { isApiStatus } from "@/lib/api-client"
import { cancelInvitations, getInvitations } from "../_lib/team-api"
import type { teamInvitations } from "../settings/_lib/types"

// Incoming join requests. Shown to admins only, and only when the team is open.
export default function TeamInvitations({
  teamId,
  onRefresh,
}: {
  teamId: string
  onRefresh?: () => void
}) {
  const router = useRouter()
  const [requests, setRequests] = useState<teamInvitations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // load the requests when this part appears
  useEffect(() => {
    getInvitations(teamId)
      .then((data) => setRequests(data.filter((item) => item.status === "PENDING")))
      .catch((err) => {
        if (isApiStatus(err, 401)) {
          router.replace("/login")
          return
        }
        if (isApiStatus(err, 403)) {
          onRefresh?.()
        } else if (isApiStatus(err, 404) && err.message.toLowerCase().includes("team not found")) {
          router.replace("/team")
          return
        }
        setError(err instanceof Error ? err.message : "Could not load requests.")
      })
      .finally(() => setLoading(false))
  }, [teamId, router, onRefresh])

  async function cancel(inviteId: string) {
    setError("")
    try {
      await cancelInvitations(teamId, inviteId)
      setRequests((old) => old.filter((item) => item.id !== inviteId))
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not cancel the invitation."
      if (isApiStatus(err, 401)) {
        router.replace("/login")
        return
      }
      if (isApiStatus(err, 403)) {
        onRefresh?.()
      } else if (isApiStatus(err, 404) && message.toLowerCase().includes("team not found")) {
        router.replace("/team")
        return
      } else if (isApiStatus(err, 404, 409)) {
        setRequests((old) => old.filter((item) => item.id !== inviteId))
      }
      setError(message)
    }
  }

  if (loading) return <p className="p-4 text-muted-foreground">Loading requests...</p>

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-destructive">{error}</p>}

      {requests.length === 0 && !error && (
        <p className="p-4 text-muted-foreground">No pending invitations.</p>
      )}

      {requests.map((item) => (
        <Card key={item.id} className="py-3">
          <CardContent className="flex items-center gap-3">
            <div className="flex-1">
              <p className="font-mono text-sm">{item.sender?.userName ?? item.senderId}</p>
              <p className="text-xs text-muted-foreground">
                Sent on {item.createdAt.slice(0, 10)}
              </p>
            </div>
          <Button size="sm" variant="outline" onClick={() => cancel(item.id)}>
            Cancel
          </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )}
