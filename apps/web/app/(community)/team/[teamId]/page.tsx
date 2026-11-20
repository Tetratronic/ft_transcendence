import Link from "next/link"
import { notFound } from "next/navigation"
import { SERVER_API_URL } from "@/lib/api"
import TeamProfile from "./TeamProfile"
import type { Team, TeamMember } from "./settings/_lib/types"

export default async function Page({
  params,
}: {
  params: Promise<{ teamId: string }>
}) {
  const { teamId } = await params
  const id = decodeURIComponent(teamId)

  let res: Response
  try {
    res = await fetch(`${SERVER_API_URL}/team/${encodeURIComponent(id)}`, {
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    })
  } catch {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-10 text-center">
        <h1 className="text-lg font-semibold">Unable to load team</h1>
        <p className="text-sm text-muted-foreground">
          The API server could not be reached. Please try again in a moment.
        </p>
        <Link href="/team" className="text-sm underline">
          Back to teams
        </Link>
      </div>
    )
  }

  if (res.status === 404) notFound()
  if (!res.ok) notFound()

  const data = await res.json()
  const team: Team | undefined = Array.isArray(data) ? data[0] : data
  if (!team) notFound()

  let members: TeamMember[] = []
  try {
    const membersRes = await fetch(
      `${SERVER_API_URL}/team/${encodeURIComponent(team.id)}/members`,
      { cache: "no-store" },
    )
    const json = membersRes.ok ? await membersRes.json() : { member: [] }
    members = Array.isArray(json) ? json : (json.member ?? [])
  } catch {
    members = []
  }

  return <TeamProfile team={team} members={members} />
}