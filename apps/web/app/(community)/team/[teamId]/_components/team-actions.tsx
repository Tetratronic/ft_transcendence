"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { MessageSquare, Settings } from "lucide-react"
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
}: {
  team: Team
  role: ViewerRole
}) {
  const router = useRouter()
  const [requestSent, setRequestSent] = useState(false)
  const [message, setMessage] = useState("")

  async function handleJoin() {
    try {
      await sendJoinRequest(team.id)
      setRequestSent(true)
    } catch {
      setMessage("Could not send the request. Try again.")
    }
  }

  async function handleLeave() {
    if (!window.confirm("Leave this team?")) return

    try {
      await leaveTeam(team.id)
      router.push("/team")
    } catch {
      setMessage("Could not leave the team. Try again.")
    }
  }
  
  return (
    <div className="flex flex-wrap items-center gap-3">
      {(role === "admin" || role === "member") && (
        <Link
          href={`/team/${team.id}/chat`}
          className={buttonVariants({ variant: "default" })}
        >
          <MessageSquare className="mr-2 h-4 w-4" />
          Team Chat
        </Link>
      )}

      {role === "admin" && (
        <Link
          href={`/team/${team.id}/settings`}
          className={buttonVariants({ variant: "outline" })}
        >
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Link>
      )}

      {role === "member" && (
        <Button variant="outline" onClick={handleLeave}>
          Leave team
        </Button>
      )}

      {role === "visitor" && team.status && (
        <Button onClick={handleJoin} disabled={requestSent}>
          {requestSent ? "Request sent" : "Request to join"}
        </Button>
      )}

      {role === "visitor" && !team.status && (
        <p className="text-sm text-muted-foreground">
          This team is closed, you can not request to join.
        </p>
      )}

      {message && <p className="text-sm text-destructive">{message}</p>}
    </div>
  )
}
