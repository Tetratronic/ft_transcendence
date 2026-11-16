import { ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { Team } from "../_lib/types"
import { notFound } from "next/navigation"

// Left box: about, ranking, members, status, created date, requirement and links
export default function TeamInfo({
  team,
  memberCount,
}: {
  team: Team
  memberCount: number
}) {
  console.log("team",team)
  // new fields: website, github, discord, ctftimeUrl
  if (!team)
      return notFound();
  const links = [
    { label: "Website", url: team.website },
    { label: "GitHub", url: team.github },
    { label: "Discord", url: team.discord },
    { label: "CTFtime", url: team.ctftimeUrl },
  ].filter((link) => link.url) // keep only the ones that are filled

  return (
    <Card>
      <CardHeader>
        <CardTitle>About</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">{team.bio}</p>

        <Separator />

        <Row label="Ranking" value={`#${team.ranking ?? "-"}`} />
        <Row label="Members" value={String(memberCount)} />
        <Row
          label="Status"
          value={
            <Badge variant={team.status ? "default" : "secondary"}>
              {team.status ? "Open" : "Closed"}
            </Badge>
          }
        />
        {/* new field: created (ISO text "2026-11-04T..." so we cut the first 10 letters) */}
        <Row label="Created" value={team.created.slice(0, 10)} />

        {team.requirement && (
          <>
            <Separator />
            <div>
              <p className="font-medium">Requirement to join</p>
              <p className="text-muted-foreground">{team.requirement}</p>
            </div>
          </>
        )}

        {links.length > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              {links.map((link) =>
                link.url!.startsWith("http") ? (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 hover:underline"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {link.label}
                  </a>
                ) : (
                  // not a real link (maybe only a username), so show it as text
                  <p key={link.label}>
                    {link.label}: {link.url}
                  </p>
                )
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

// one line: label on the left, value on the right
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-medium">{label}</span>
      <span className="text-muted-foreground">{value}</span>
    </div>
  )
}
