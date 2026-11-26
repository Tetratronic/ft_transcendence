"use client"

import { use, useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { apiFetch } from "@/lib/api-client"
import { SERVER_API_URL } from "@/lib/api"
import { notFound } from "next/navigation"
import TeamProfile from "./TeamProfile"
import type { Team, TeamMember } from "./settings/_lib/types"

type LoadState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error"; message: string }
  | { status: "ready"; team: Team; members: TeamMember[] }

export default function Page({
  params,
}: {
  params: Promise<{ teamId: string }>
}) {
  const { teamId } = use(params)
  const id = decodeURIComponent(teamId)
  const router = useRouter()
  const [state, setState] = useState<{ id: string; value: LoadState } | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    ;(async () => {
      try {
        const res = await apiFetch(`/team/${encodeURIComponent(id)}`, {
          signal: controller.signal,
        })
        if (res.status === 401) {
          router.replace("/login")
          return
        }
        if (res.status === 404) {
          if (!controller.signal.aborted) setState({ id, value: { status: "not-found" } })
          return
        }
        if (!res.ok) throw new Error(`Failed to load team (${res.status})`)

        const data = await res.json()
        const team: Team | undefined = Array.isArray(data) ? data[0] : data
        if (!team) {
          if (!controller.signal.aborted) setState({ id, value: { status: "not-found" } })
          return
        }

        const membersRes = await apiFetch(`/team/${encodeURIComponent(team.id)}/members`, {
          signal: controller.signal,
        })
        const json = membersRes.ok ? await membersRes.json() : { member: [] }
        const members: TeamMember[] = Array.isArray(json) ? json : (json.member ?? [])

        if (!controller.signal.aborted) {
          setState({ id, value: { status: "ready", team, members } })
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        setState({
          id,
          value: {
            status: "error",
            message: err instanceof Error ? err.message : "Could not load team.",
          },
        })
      }
    })()

    return () => controller.abort()
  }, [id, router, refreshTick])

  const current = state?.id === id ? state.value : { status: "loading" as const }

  if (current.status === "loading") {
    return <p className="p-10 text-muted-foreground">Loading...</p>
  }
  if (current.status === "not-found") {
    return <p className="p-10 text-muted-foreground">Team not found.</p>
  }
  if (current.status === "error") {
    return <p className="p-10 text-destructive">{current.message}</p>
  }


  return <TeamProfile team={current.team} members={current.members} onRefresh={refresh} />
}