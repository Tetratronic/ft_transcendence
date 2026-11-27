"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { canManageTeams } from "@/lib/moderation-permissions";
import { getTeamRole } from "../_lib/get-role";
import type { Team, TeamMember } from "../_lib/types";
import TeamInvitations from "./_components/invite-request";
import JoinRequests from "./_components/join-requests";
import MemberList from "./_components/member-list";
import PostForm from "./_components/post-form";
import TeamActions from "./_components/team-actions";
import TeamHeader from "./_components/team-header";
import TeamInfo from "./_components/team-info";
import TeamPosts from "./_components/TeamPosts";

/** Decides which team sections and tabs to show based on the viewer's role. */
export default function TeamProfile({
  team,
  members,

}: {
  team: Team
  members: TeamMember[]
  
}) {
  const { user } = useCurrentUser();

  if (!user) {
    return <p className="p-10 text-muted-foreground">Loading...</p>;
  }

  const role = getTeamRole(user, team, members);
  const canManage = role === "admin" || canManageTeams(user.role);
  const canPost = role === "admin" || role === "member";
  const canSeeRequests = role === "admin" && team.status;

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

      <TeamActions team={team} role={role} canManage={canManage}  />

      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2">
          <Tabs defaultValue={canPost ? "posts" : "members"}>
            <TabsList>
              {canPost && <TabsTrigger value="posts">Posts</TabsTrigger>}
              <TabsTrigger value="members">Members</TabsTrigger>
              {canSeeRequests && <TabsTrigger value="requests">Requests</TabsTrigger>}
              {canSeeRequests && <TabsTrigger value="invitations">Invitations</TabsTrigger>}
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

            {canSeeRequests && (
              <TabsContent value="invitations">
                <TeamInvitations teamId={team.id}  />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>

      <TeamInfo team={team} memberCount={members.length} />

      {(canPost || canManage) && <TeamPosts teamId={team.id} viewerRole={role} />}
    </div>
  );
}
