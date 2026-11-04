import { Globe } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { IMAGE_BASE } from "../_lib/team-api"
import type { Team } from "../_lib/types"

// Top box: logo, name, tagline, country flag and categories
export default function TeamHeader({ team }: { team: Team }) {
  console.log("team url ", team.imageUrl);
  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            
            {team.imageUrl && <AvatarImage src={`${IMAGE_BASE}${team.imageUrl}`} alt={team.name} />}
            <AvatarFallback>{team.name.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <h1 className="text-xl font-semibold">{team.name}</h1>
            {/* new field: tagline */}
            {team.tagline && <p className="text-sm text-muted-foreground">{team.tagline}</p>}
          </div>

          {team.country ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://flagcdn.com/w40/${team.country.toLowerCase()}.png`}
              alt={`${team.country} flag`}
              width={33}
              height={20}
              className="rounded border"
            />
          ) : (
            <Globe className="h-6 w-6 text-muted-foreground" />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {team.category?.map((item) => (
            <Badge key={item} variant="secondary">
              {item}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
