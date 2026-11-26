"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { isApiStatus } from "@/lib/api-client"
import { answerJoinRequest, getJoinRequests } from "../_lib/team-api"
import type { JoinRequest } from "../settings/_lib/types"

// Incoming join requests. Shown to admins only, and only when the team is open.
export default function JoinRequests({
  teamId,
  onRefresh,
}: {
  teamId: string
  onRefresh?: () => void
}) {
  const router = useRouter()
  const [requests, setRequests] = useState<JoinRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // load the requests when this part appears
  useEffect(() => {
    getJoinRequests(teamId)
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

  // accept = true -> accept, accept = false -> reject
  async function answer(requestId: string, accept: boolean) {
    setError("")
    try {
      await answerJoinRequest(teamId, requestId, accept)
      // remove the answered request from the screen
      setRequests((old) => old.filter((item) => item.id !== requestId))
      if (accept) onRefresh?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update the request."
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
        // Stale, expired, already answered, or user already in team: remove from list.
        setRequests((old) => old.filter((item) => item.id !== requestId))
      }
      setError(message)
    }
  }

  if (loading) return <p className="p-4 text-muted-foreground">Loading requests...</p>

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-destructive">{error}</p>}

      {requests.length === 0 && !error && (
        <p className="p-4 text-muted-foreground">No pending requests.</p>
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

            <Button size="sm" onClick={() => answer(item.id, true)}>
              Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => answer(item.id, false)}>
              Reject
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
