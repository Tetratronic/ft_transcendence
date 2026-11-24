"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, House, MessagesCircle, Search, Terminal, UserRoundGroup, Users } from "lucide-react";
import { LegalLinks } from "@/components/legal-links";
import { SidebarAccountMenu } from "@/components/sidebar-account-menu";
import { cn } from "@/lib/utils";

const NAVIGATION = [
  { label: "Home", href: "/dashboard", icon: House },
  { label: "Search", href: "/search", icon: Search },
  { label: "Friends", href: "/friends", icon: Users },
  { label: "Chat", href: "/chat", icon: MessagesCircle },
  { label: "CTF events", href: "/ctfs", icon: Flag },
  { label: "Teams", href: "/team", icon: UserRoundGroup },
] as const;

export function AppSidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const labelClass = cn(!mobile && "md:hidden xl:inline");
  const sectionClass = cn(!mobile && "md:hidden xl:flex");

  return (
    <div className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-2 px-3 pt-6 pb-5">
        <Link
          href="/dashboard"
          aria-label="Ring Zero home"
          onClick={onNavigate}
          className="group flex min-h-11 items-center gap-3 rounded-xl px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/40 bg-primary/10 text-primary shadow-[0_0_24px_-8px_var(--primary)] transition-colors group-hover:border-primary/70 group-hover:bg-primary/15">
            <Terminal aria-hidden="true" className="size-5" />
          </span>
          <span className={cn("flex min-w-0 flex-col", !mobile && "md:hidden xl:flex")}>
            <span className="font-display text-sm font-bold leading-tight tracking-tight">
              Ring Zero<span className="text-primary">_</span>
            </span>
            <span className="mt-0.5 font-mono text-[10px] italic uppercase tracking-[0.18em] text-muted-foreground">
              security community
            </span>
          </span>
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-auto">
        <div className="flex w-full min-w-0 flex-col px-3 py-2">
          <div
            className={cn(
              "mb-2 flex h-6 shrink-0 items-center px-2 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground/60",
              sectionClass,
            )}
          >
            Menu
          </div>
          <nav aria-label="Primary navigation" className="w-full text-sm">
            <ul className="flex w-full min-w-0 flex-col gap-1.5">
              {NAVIGATION.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href} className="relative">
                    <Link
                      href={href}
                      data-active={active || undefined}
                      aria-current={active ? "page" : undefined}
                      aria-label={label}
                      title={label}
                      onClick={onNavigate}
                      className="app-nav-link flex w-full items-center overflow-hidden text-left ring-sidebar-ring outline-hidden focus-visible:ring-2 [&_svg]:shrink-0 [&>span:last-child]:truncate"
                    >
                      <Icon aria-hidden="true" />
                      <span className={labelClass}>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-3 py-6">
        <SidebarAccountMenu mobile={mobile} onNavigate={onNavigate} />
        {mobile ? (
          <div className="px-2 pt-1" onClick={onNavigate}>
            <LegalLinks />
          </div>
        ) : null}
      </div>
    </div>
  );
}
