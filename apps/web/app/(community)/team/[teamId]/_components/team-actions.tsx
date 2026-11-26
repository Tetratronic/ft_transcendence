"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Settings } from "lucide-react"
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
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { isApiStatus } from "@/lib/api-client"
import { getMyJoinRequest, leaveTeam, sendJoinRequest } from "../_lib/team-api"
import type { Team, ViewerRole } from "../settings/_lib/types"

// The buttons under the header. Which one shows depends on the role:
//   admin   -> Settings
//   member  -> Leave team
//   visitor -> Request to join (only if the team is open)
export default function TeamActions({
  team,
  role,
  canManage,
  onRefresh,
}: {
  team: Team
  role: ViewerRole
  canManage: boolean
  onRefresh?: () => void
}) {
  const router = useRouter()
  const [requestSent, setRequestSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [checkingRequest, setCheckingRequest] = useState(
    !canManage && role === "visitor" && team.status
  )
  const [message, setMessage] = useState("")
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (canManage || role !== "visitor" || !team.status) {
      setCheckingRequest(false)
      return
    }

    const controller = new AbortController()
    setCheckingRequest(true)

    getMyJoinRequest(team.id, controller.signal)
      .then((existing) => {
        if (controller.signal.aborted) return
        setRequestSent(existing?.status === "PENDING" && !existing.expired)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        if (isApiStatus(err, 401)) {
          router.replace("/login")
        } else if (isApiStatus(err, 404) && err.message.toLowerCase().includes("team not found")) {
          router.replace("/team")
        }
        // Ignore other lookup failures so the visitor can still try requesting.
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingRequest(false)
      })

    return () => controller.abort()
  }, [canManage, role, team.id, team.status, router])

  async function handleJoin() {
    if (sending || requestSent) return
    setSending(true)
    setMessage("")

    try {
      await sendJoinRequest(team.id)
      setRequestSent(true)
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Could not send the request. Try again."
      const lower = errorMessage.toLowerCase()
      if (isApiStatus(err, 401)) {
        router.replace("/login")
        return
      }
      if (isApiStatus(err, 404) && lower.includes("team not found")) {
        router.replace("/team")
        return
      }
      if (isApiStatus(err, 409)) {
        if (lower.includes("already sent")) {
          setRequestSent(true)
          return
        }
        if (lower.includes("already in this team") || lower.includes("closed")) {
          onRefresh?.()
          return
        }
        getMyJoinRequest(team.id)
          .then((existing) => setRequestSent(existing?.status === "PENDING" && !existing.expired))
          .catch(() => undefined)
      }
      setMessage(errorMessage)
    } finally {
      setSending(false)
    }
  }

  async function handleLeave() {
    if (leaving) return
    setLeaving(true)
    setMessage("")

    try {
      await leaveTeam(team.id)
      setLeaveOpen(false)
      router.push("/team")
    } catch (err) {
      setLeaveOpen(false)
      setLeaving(false)
      if (isApiStatus(err, 401)) {
        router.replace("/login")
        return
      }
      if (isApiStatus(err, 404) && err.message.toLowerCase().includes("team not found")) {
        router.replace("/team")
        return
      }
      setMessage(err instanceof Error ? err.message : "Could not leave the team. Try again.")
    }
  }
  
  return (
    <div className="flex flex-wrap items-center gap-3">
      {canManage && (
        <Link
          href={`/team/${team.id}/settings`}
          className={buttonVariants({ variant: "outline" })}
        >
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Link>
      )}

      {role === "member" && (
        <AlertDialog
          open={leaveOpen}
          onOpenChange={(open) => {
            if (!leaving) setLeaveOpen(open)
          }}
        >
          <AlertDialogTrigger render={<Button variant="outline" disabled={leaving} />}>
            {leaving ? "Leaving…" : "Leave team"}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Leave {team.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to leave <strong>{team.name}</strong>? You will need a new invite or join request to return.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={leaving}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={leaving}
                onClick={() => void handleLeave()}
              >
                {leaving ? "Leaving…" : "Leave team"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {!canManage && role === "visitor" && team.status && (
        <Button onClick={handleJoin} disabled={checkingRequest || sending || requestSent}>
          {sending ? "Sending…" : requestSent ? "Request sent" : "Request to join"}
        </Button>
      )}

      {!canManage && role === "visitor" && !team.status && (
        <p className="text-sm text-muted-foreground">
          This team is closed, you can not request to join.
        </p>
      )}

      {message && <p className="text-sm text-destructive">{message}</p>}
    </div>
  )
}
