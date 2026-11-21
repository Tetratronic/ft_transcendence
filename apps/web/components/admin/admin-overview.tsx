"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { ApiError } from "@/lib/posts-api";
import { getAdminStats, type AdminStats as Stats } from "@/lib/admin-api";
import { hasPermission, roleLabels } from "@/lib/admin-permissions";
import type { AdminSession } from "@/lib/admin-session";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { AdminStats } from "./admin-stats";

const shortcuts = [
  {
    href: "/admin/users",
    label: "Manage users",
    description: "View accounts, roles, bans, and access.",
    permission: "users.read",
    icon: Users,
  },
  {
    href: "/team",
    label: "Manage teams",
    description: "Open any team to edit or delete it.",
    permission: "teams.manage",
    icon: UsersRound,
  },
  {
    href: "/admin/roles",
    label: "Roles and permissions",
    description: "See what every role can do and who you can promote.",
    permission: "users.role.assign",
    icon: KeyRound,
  },
  {
    href: "/admin/audit",
    label: "Audit log",
    description: "Review every administrative action.",
    permission: "audit.read",
    icon: ClipboardList,
  },
] as const;

const roleCopy: Record<string, string> = {
  MODERATOR:
    "Review the community, find members, and restrict abusive accounts.",
  ADMIN:
    "Manage members, roles below your level, sessions, and account access.",
  SUPERADMIN:
    "Full control over people, roles, permissions, and the audit trail.",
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
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-3">
          <Badge variant="secondary">{roleLabels[actor.role]} workspace</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">
            Community overview
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {roleCopy[actor.role] ??
              "Manage people, permissions, and community access."}
          </p>
        </div>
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
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <AdminStats stats={stats} />

      <section aria-labelledby="shortcuts-title" className="flex flex-col gap-4">
        <h2 id="shortcuts-title" className="text-xl font-semibold tracking-tight">
          Your workspace
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleShortcuts.map(({ href, label, description, icon: Icon }) => (
            <Card key={href} size="sm">
              <CardHeader>
                <CardTitle>{label}</CardTitle>
                <CardDescription>{description}</CardDescription>
                <div className="mt-2 flex size-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Icon aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  render={<Link href={href} />}
                  nativeButton={false}
                >
                  Open
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" />
            Your permissions
          </CardTitle>
          <CardDescription>
            Actions outside these permissions are rejected by the API.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {actor.permissions.map((permission) => (
            <Badge key={permission} variant="outline">
              {permission}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
