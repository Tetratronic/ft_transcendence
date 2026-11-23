import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { TeamMember } from "../settings/_lib/types"
import { API_URL } from "@/lib/api"

// List of members. Everyone can see it (admin, member and visitor).
export default function MemberList({ members }: { members: TeamMember[] }) {
  if (members.length === 0) {
    return <p className="p-4 text-muted-foreground">No members yet.</p>
  }

  return (
    <div className="space-y-2">
      {members.map((member) => {
        const fullName = `${member.name} ${member.lastname}`.trim()
        const initials = `${member.name?.[0] ?? ""}${member.lastname?.[0] ?? ""}`.toUpperCase()
        const profileHref = `/profile/${encodeURIComponent(member.profileId || member.User_id)}`
        const avatarSrc = member.imageUrl
          ? /^(https?:\/\/|\/)/.test(member.imageUrl)
            ? member.imageUrl
            : `${API_URL}/avatar/${encodeURIComponent(member.imageUrl)}`
          : undefined

        return (
          <Card key={member.id} className="py-3 transition-colors hover:bg-muted/40">
            <CardContent className="flex items-center gap-3">
              <Link
                href={profileHref}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar>
                  {avatarSrc && <AvatarImage src={avatarSrc} alt={fullName} />}
                  <AvatarFallback>{initials || "?"}</AvatarFallback>
                </Avatar>

                <span className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                  {fullName || member.username || "Unknown user"}
                </span>
              </Link>

              <Badge variant="outline" className="shrink-0 capitalize">
                {member.role.toLowerCase()}
              </Badge>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}