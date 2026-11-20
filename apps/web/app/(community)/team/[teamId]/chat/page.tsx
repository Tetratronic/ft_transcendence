import Link from "next/link";
import { notFound } from "next/navigation";
import { SERVER_API_URL } from "@/lib/api";
import type { Team, TeamMember } from "../settings/_lib/types";
import TeamChatView from "./TeamChatView";

export default async function TeamChatPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const id = decodeURIComponent(teamId);

  let teamRes: Response;
  try {
    teamRes = await fetch(`${SERVER_API_URL}/team/${encodeURIComponent(id)}`, {
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-10 text-center">
        <h1 className="text-lg font-semibold">Unable to load team chat</h1>
        <p className="text-sm text-muted-foreground">
          The API server could not be reached. Please try again in a moment.
        </p>
        <Link href="/team" className="text-sm underline">
          Back to teams
        </Link>
      </div>
    );
  }

  if (!teamRes.ok) notFound();

  const data = await teamRes.json();
  const team: Team | undefined = Array.isArray(data) ? data[0] : data;
  if (!team) notFound();

  let members: TeamMember[] = [];
  try {
    const membersRes = await fetch(
      `${SERVER_API_URL}/team/${encodeURIComponent(team.id)}/members`,
      { cache: "no-store" },
    );
    const membersJson = membersRes.ok ? await membersRes.json() : [];
    members = Array.isArray(membersJson)
      ? membersJson
      : (membersJson.member ?? []);
  } catch {
    members = [];
  }

  return <TeamChatView team={team} members={members} />;
}
