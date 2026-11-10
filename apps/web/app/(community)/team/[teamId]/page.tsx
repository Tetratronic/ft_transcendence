"use client"
import { notFound } from "next/navigation"
import TeamProfile from "./TeamProfile"
 
export default async function Page({
  params,
}: {
  params: Promise<{ teamId: string }>
}) {
  const { teamId } = await params
  const id = decodeURIComponent(teamId)
 
  const res = await fetch(`http://localhost:3001/team/${id}`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  })
  if (!res.ok) notFound()
 
  const data = await res.json()
  const team = Array.isArray(data) ? data[0] : data
  if (!team) notFound()
 
  const membersRes = await fetch(`http://localhost:3001/team/${id}/members`, {
    cache: "no-store",
  })
  const json = membersRes.ok ? await membersRes.json() : { member: [] }
 
  return <TeamProfile team={team} members={json.member ?? []} />
}