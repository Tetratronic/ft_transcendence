"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import { getAdminStats, type AdminStats as Stats } from "@/lib/admin-api";
import {
  hasPermission,
  roleLabels,
} from "@/lib/admin-permissions";
import type { AdminSession } from "@/lib/admin-session";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { AdminPageHeader, AdminSectionHeader } from "./admin-headers";

const shortcuts = [
  {
    href: "/admin/users",
    label: "Manage users",
    description: "View accounts, roles, bans, and access.",
    permission: "users.read",
  },
  {
    href: "/team",
    label: "Manage teams",
    description: "Open any team to edit or delete it.",
    permission: "teams.manage",
  },
  {
    href: "/admin/roles",
    label: "Roles and permissions",
    description: "See what every role can do and who you can promote.",
    permission: "users.role.assign",
  },
] as const;

const roleCopy: Record<string, string> = {
  MODERATOR:
    "Review the community, find members, and restrict abusive accounts.",
  ADMIN:
    "Manage members, roles, sessions, and account access.",
};

export function AdminOverview({ actor }: { actor: AdminSession }) {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdminStats(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setStats(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          router.replace("/dashboard");
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load statistics.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [refreshCount, router]);

  const visibleShortcuts = shortcuts.filter((item) =>
    hasPermission(actor.permissions, item.permission),
  );

  return (
    <div className="flex flex-col gap-10">
      <AdminPageHeader
        title="Community overview"
        description={
          roleCopy[actor.role] ??
          "Manage people, permissions, and community access."
        }
        actions={
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setRefreshCount((count) => count + 1);
            }}
          >
            {loading ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
            )}
            Refresh
          </Button>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <AdminStats stats={stats} />

      <section aria-labelledby="shortcuts-title" className="flex flex-col gap-4">
        <AdminSectionHeader
          id="shortcuts-title"
          title="Workspace"
          description={`Sections available to ${roleLabels[actor.role]}.`}
        />
        <ul className="divide-y divide-border border-b border-border">
          {visibleShortcuts.map(({ href, label, description }) => (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "group flex flex-col gap-1 py-4",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <span className="text-sm font-medium group-hover:underline group-hover:underline-offset-4">
                  {label}
                </span>
                <span className="text-xs text-muted-foreground">
                  {description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type MetricKey = "users" | "posts" | "staff" | "banned";

const metrics: ReadonlyArray<{
  key: MetricKey;
  label: string;
  detail: string;
  alert?: boolean;
}> = [
  {
    key: "users",
    label: "Community members",
    detail: "All registered accounts",
  },
  {
    key: "posts",
    label: "Published posts",
    detail: "Conversations in the community",
  },
  {
    key: "staff",
    label: "Staff members",
    detail: "Moderators and administrators",
  },
  {
    key: "banned",
    label: "Banned accounts",
    detail: "Access currently restricted",
    alert: true,
  },
];

function AdminStats({ stats }: { stats: Stats | null }) {
  return (
    <section aria-label="Community statistics">
      <dl className="grid grid-cols-2 gap-px border-t border-border bg-border xl:grid-cols-4">
        {metrics.map(({ key, label, detail, alert }) => {
          const value = stats?.[key];
          const highlight = alert && typeof value === "number" && value > 0;
          return (
            <div
              key={key}
              className="flex flex-col gap-1 bg-background py-5 pr-5"
            >
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="flex flex-col gap-1">
                {stats ? (
                  <span
                    className={cn(
                      "text-3xl font-semibold tabular-nums sm:text-4xl",
                      highlight && "text-destructive",
                    )}
                  >
                    {stats[key].toLocaleString()}
                  </span>
                ) : (
                  <Skeleton className="h-9 w-20" />
                )}
                <span className="text-xs text-muted-foreground">{detail}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
