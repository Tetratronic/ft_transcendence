"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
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
import { leaveTeam, sendJoinRequest } from "../_lib/team-api"
import type { Team, ViewerRole } from "../settings/_lib/types"

// The buttons under the header. Which one shows depends on the role:
//   admin   -> Settings
//   member  -> Leave team
//   visitor -> Request to join (only if the team is open)
export default function TeamActions({
  team,
  role,
  canManage,
}: {
  team: Team
  role: ViewerRole
  canManage: boolean
}) {
  const router = useRouter()
  const [requestSent, setRequestSent] = useState(false)
  const [message, setMessage] = useState("")
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)

  async function handleJoin() {
    try {
      await sendJoinRequest(team.id)
      setRequestSent(true)
    } catch {
      setMessage("Could not send the request. Try again.")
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
    } catch {
      setLeaveOpen(false)
      setMessage("Could not leave the team. Try again.")
      setLeaving(false)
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
        <Button onClick={handleJoin} disabled={requestSent}>
          {requestSent ? "Request sent" : "Request to join"}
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
