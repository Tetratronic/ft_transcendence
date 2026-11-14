

import { notFound } from "next/navigation"
import TeamProfile from "./TeamProfile"
import type { Team, TeamMember } from "./settings/_lib/types"
import { AlertTitle } from "@/components/ui/alert"

export default async function Page({
  params,
}: {
  params: Promise<{ teamId: string }>
}) {
  const { teamId } = await params
  const id = decodeURIComponent(teamId)

  console.log("id", id)
  if (!id) alert("id is empty" )
  const res = await fetch(`http://localhost:3001/team/${id}`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  })
  console.log("res",res);
  if (!res.ok) notFound()

  const data = await res.json()
  const team: Team | undefined = Array.isArray(data) ? data[0] : data
  if (!team) notFound()

  const membersRes = await fetch(`http://localhost:3001/team/${team.id}/members`, {
    cache: "no-store",
  })
  const json = membersRes.ok ? await membersRes.json() : { member: [] }

  const members: TeamMember[] =  Array.isArray(json) ? json : (json.member ?? [])
 
  return <TeamProfile team={team} members={members} />
}