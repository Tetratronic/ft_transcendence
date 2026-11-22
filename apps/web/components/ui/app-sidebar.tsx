"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, House, MessagesCircle, Search, Terminal, UserRoundGroup, Users } from "lucide-react";
import { LegalLinks } from "@/components/legal-links";
import { SidebarAccountMenu } from "@/components/sidebar-account-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Home", href: "/dashboard", icon: House },
  { label: "Search", href: "/search", icon: Search },
  { label: "Friends", href: "/friends", icon: Users },
  { label: "Chat", href: "/chat", icon: MessagesCircle },
  { label: "CTF events", href: "/ctfs", icon: Flag },
  { label: "Teams", href: "/team", icon: UserRoundGroup },
];

export function AppSidebar({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const labelClass = cn(!mobile && "md:hidden xl:inline");
  const sectionClass = cn(!mobile && "md:hidden xl:flex");

  return (
    <Sidebar collapsible="none" className="w-full!">
      <SidebarHeader className="px-3 pt-6 pb-5">
        <Link
          href="/dashboard/"
          aria-label="Ring Zero home"
          onClick={() => setOpenMobile(false)}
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
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupLabel className={cn("mb-2 h-6 px-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground/60", sectionClass)}>
            Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <nav aria-label="Primary navigation">
              <SidebarMenu className="gap-1.5">
                {navigation.map(({ label, href, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        render={<Link href={href} />}
                        isActive={active}
                        aria-current={active ? "page" : undefined}
                        aria-label={label}
                        title={label}
                        onClick={() => setOpenMobile(false)}
                        className="app-nav-link"
                      >
                        <Icon aria-hidden="true" />
                        <span className={labelClass}>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-3 px-3 py-6">
        <SidebarAccountMenu mobile={mobile} />
        <div className={cn("px-2 pt-1", !mobile && "md:hidden xl:block")} onClick={() => setOpenMobile(false)}>
          <LegalLinks />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
