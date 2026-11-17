"use client"

import { ChevronLeft, Image as ImageIcon, Globe, Link } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { API_URL } from "@/lib/api"
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
 
type Team = {
    id: string;
    name: string;
    imageUrl?: string;
    country?: string;
    category: string[];
    bio: string;
    ranking?: string;
    requirement?: string;
    status: boolean;
    members?: unknown[];
    Owner_id: string;
}
 
type TeamMember = {
    id: string;
    role: string; // change to your enum if your API returns it as a string
    userId: string;
}
 
type User = {
    userName: string;
    id: string;
    email: string;
}
 
// path where your NestJS serves uploaded images
const IMAGE_BASE = "http://localhost:3001/avatar/"
 
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ChevronLeft } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import JoinRequests from "./_components/join-requests"
import MemberList from "./_components/member-list"
import PostForm from "./_components/post-form"
import TeamActions from "./_components/team-actions"
import TeamHeader from "./_components/team-header"
import TeamInfo from "./_components/team-info"
import TeamInvitations from "./_components/invite-request"
import { getRole } from "./_lib/get-role"
import { getCurrentUser } from "./_lib/team-api"
import type { CurrentUser, Team, TeamMember } from "./settings/_lib/types"

// This file only DECIDES what to show. The real UI is in _components.
export default function TeamProfile({
  team,
  members,
}: {
  team: Team
  members: TeamMember[]
}) {
  const router = useRouter()
  const [user, setUser] = useState<CurrentUser | null>(null)

  // get the logged in user, if not logged in go to login
  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => router.replace("/login"))
  }, [router])

  if (!user) {
    return <p className="p-10 text-muted-foreground">Loading...</p>
  }

  // 1) who is looking?
  const role = getRole(user, team, members)

  // 2) what can this person see?
  const canPost = role === "admin" || role === "member"
  const canSeeRequests = role === "admin"  // status true = team is open

  return (
    <div className="mx-auto w-[90%] max-w-5xl space-y-4 py-10">
      <Link
        href="/team"
        className="flex items-center text-sm text-muted-foreground hover:underline"
      >
        <ChevronLeft className="h-4 w-4" />
        back to team
      </Link>

      <TeamHeader team={team} />

      <TeamActions team={team} role={role} />

      <div className="grid gap-3 md:grid-cols-3">
        {/* left: info (everyone) */}
      

        {/* right: tabs */}
        <div className="md:col-span-2">
          <Tabs defaultValue={canPost ? "posts" : "members"}>
            <TabsList>
              {canPost && <TabsTrigger value="posts">Posts</TabsTrigger>}
              <TabsTrigger value="members">Members</TabsTrigger>
              {canSeeRequests && <TabsTrigger value="requests">Requests</TabsTrigger>}
              {canSeeRequests && <TabsTrigger value="invitations" >Invitations </TabsTrigger>}
            </TabsList>

            {canPost && (
              <TabsContent value="posts">
                <PostForm teamId={team.id} />
              </TabsContent>
            )}
           
            <TabsContent value="members">
              <MemberList members={members} />
            </TabsContent>

            {canSeeRequests && (
              <TabsContent value="requests">
                <JoinRequests teamId={team.id} />
              </TabsContent>
            )}
             {canSeeRequests  && (
              <TabsContent value="invitations">
                <TeamInvitations teamId={team.id} />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
          <TeamInfo team={team || null} memberCount={members.length} />
    </div>
  )
}
