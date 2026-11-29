"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { API_URL } from "@/lib/api";
import { getAdminUser, type AdminUser, type RoleMatrix } from "@/lib/admin-api";
import type { AdminSession } from "@/lib/admin-session";
import { roleLabels } from "@/lib/admin-permissions";
import { cn } from "@/lib/utils";
import { AdminUserDetail } from "./user-detail";

export function UserPage({
  actor,
  initialUser,
  matrix,
}: {
  actor: AdminSession;
  initialUser: AdminUser;
  matrix: RoleMatrix;
}) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser>(initialUser);

  const name =
    [user.profile?.name, user.profile?.lastName].filter(Boolean).join(" ") ||
    user.username;
  const banned = Boolean(user.bannedAt);
  const avatarSrc = user.profile?.imageUrl
    ? `${API_URL}/avatar/${encodeURIComponent(user.profile.imageUrl)}`
    : undefined;
  const initials = name.slice(0, 2).toUpperCase();

  async function refresh() {
    try {
      const detail = await getAdminUser(user.id);
      setUser(detail);
    } catch {
      // Keep the current user on failure.
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/admin/users"
        className={cn(buttonVariants({ variant: "outline" }), "w-fit")}
      >
        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
        Back to users
      </Link>

      <header className="flex flex-wrap items-center gap-4">
        <Avatar size="lg">
          {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="text-sm text-muted-foreground">
            @{user.username}
            {user.email ? ` · ${user.email}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-sm">
          <span className="font-medium">{roleLabels[user.role]}</span>
          <span className={banned ? "text-destructive" : "text-muted-foreground"}>
            {banned ? "Banned" : "Active"}
          </span>
        </div>
      </header>

      <AdminUserDetail
        actor={actor}
        user={user}
        matrix={matrix}
        onRefresh={() => void refresh()}
        onDeleted={() => {
          router.push("/admin/users");
          router.refresh();
        }}
      />
    </div>
  );
}
