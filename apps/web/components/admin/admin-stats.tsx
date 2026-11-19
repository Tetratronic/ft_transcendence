import { Ban, FileText, ShieldCheck, Users } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminStats as Stats } from "@/lib/moderation-api";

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

export function AdminStats({ stats }: { stats: Stats | null }) {
  return (
    <section aria-label="Community statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              <p className="text-3xl font-semibold tabular-nums">{stats[key].toLocaleString()}</p>
            ) : (
              <Skeleton className="h-9 w-20" />
            )}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
