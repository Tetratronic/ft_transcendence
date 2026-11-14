import type { CurrentUser, Team, TeamMember, ViewerRole } from "../settings/_lib/types"

// Answers one question: "who is looking at this page?"
//   "admin"   -> owner or admin of the team
//   "member"  -> normal member
//   "visitor" -> not in the team
export function getRole(
  user: CurrentUser,
  team: Team,
  members: TeamMember[]
): ViewerRole {
  // the owner of the team is always an admin
  if (team.Owner_id === user.id) return "admin"

  // look for the user in the member list
  const me = members.find((member) => member.User_id === user.id)
  console.log("user role", me);
  if (!me) return "visitor"
  if (me.role === "OWNER" || me.role === "ADMIN") return "admin"
  return "member"
}
