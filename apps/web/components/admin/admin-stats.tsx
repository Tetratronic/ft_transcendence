import { Ban, FileText, ShieldCheck, UserCheck, Users } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminStats as Stats } from "@/lib/admin-api";

const metrics = [
  { key: "users", label: "Community members", detail: "All registered accounts", icon: Users },
  {
    key: "posts",
    label: "Published posts",
    detail: "Conversations in the community",
    icon: FileText,
  },
  {
    key: "staff",
    label: "Staff members",
    detail: "Moderators and administrators",
    icon: ShieldCheck,
  },
  { key: "banned", label: "Banned accounts", detail: "Access currently restricted", icon: Ban },
] as const;

const secondaryMetrics = [
  { key: "verified", label: "Verified emails", icon: UserCheck },
] as const;

export function AdminStats({ stats }: { stats: Stats | null }) {
  return (
    <section aria-label="Community statistics" className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ key, label, detail, icon: Icon }) => (
          <Card key={key} size="sm">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
              <CardDescription>{detail}</CardDescription>
              <CardAction>
                <Icon aria-hidden="true" />
              </CardAction>
            </CardHeader>
            <CardContent>
              {stats ? (
                <p className="text-3xl font-semibold tabular-nums">
                  {stats[key].toLocaleString()}
                </p>
              ) : (
                <Skeleton className="h-9 w-20" />
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {secondaryMetrics.map(({ key, label, icon: Icon }) => (
          <Card key={key} size="sm">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
              <CardAction>
                <Icon aria-hidden="true" />
              </CardAction>
            </CardHeader>
            <CardContent>
              {stats ? (
                <p className="text-2xl font-semibold tabular-nums">
                  {stats[key].toLocaleString()}
                </p>
              ) : (
                <Skeleton className="h-8 w-16" />
              )}
            </CardContent>
          </Card>
        ))}
        <Card size="sm">
          <CardHeader>
            <CardTitle>Role distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {stats ? (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(stats.roles).map(([role, count]) => (
                  <div key={role} className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{role}</dt>
                    <dd className="font-medium tabular-nums">{count.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <Skeleton className="h-16 w-full" />
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
