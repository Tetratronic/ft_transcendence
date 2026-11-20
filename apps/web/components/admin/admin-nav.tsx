"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { hasPermission, type Permission } from "@/lib/admin-permissions";

const items = [
  { href: "/admin", label: "Overview", permission: "admin.access" },
  { href: "/admin/users", label: "Users", permission: "users.read" },
  { href: "/admin/roles", label: "Roles", permission: "users.role.assign" },
  { href: "/admin/audit", label: "Audit log", permission: "audit.read" },
] as const satisfies ReadonlyArray<{
  href: string;
  label: string;
  permission: Permission;
}>;

export function AdminNav({
  permissions,
}: {
  permissions: readonly string[];
}) {
  const pathname = usePathname();
  const visible = items.filter((item) =>
    hasPermission(permissions, item.permission),
  );

  return (
    <nav
      aria-label="Administration sections"
      className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 sm:px-8"
    >
      {visible.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative shrink-0 px-3 py-3 text-sm font-medium text-muted-foreground transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-transparent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active &&
                "text-foreground after:bg-primary",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
