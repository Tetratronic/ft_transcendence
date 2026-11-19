import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { TeamMember } from "../settings/_lib/types"
import { API } from "@/app/(community)/profile/settings/config"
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

        return (
          <Card key={member.id} className="py-3">
            <CardContent className="flex items-center gap-3">
              <Avatar>
                {member.imageUrl && (
                  <AvatarImage
                    src={`${API_URL}/${member.imageUrl}`}
                    alt={fullName}
                  />
                )}
                <AvatarFallback>{initials || "?"}</AvatarFallback>
              </Avatar>

              <span className="flex-1 truncate text-sm font-medium">
                {fullName || "Unknown user"}
              </span>

              <Badge variant="outline" className="capitalize">
                {member.role.toLowerCase()}
              </Badge>
            </CardContent>
          </Card>
        )
      })}
    </div>
)}