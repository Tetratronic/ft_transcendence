"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Flag, House, PenLine, Settings, Terminal, UserRound, UserRoundGroup, Users, Search, MessagesCircle, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarAccountMenu } from "@/components/sidebar-account-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Home", href: "/dashboard", icon: House },
  { label: "Friends", href: "/friends", icon: Users },
  { label: "Search", href: "/search", icon: Search }, // Placeholder for future search functionality
  { label: "Chat", href: "/chat", icon: MessagesCircle }, // Placeholder for future explore functionality
  { label: "Notifications", href: "/notifs", icon: Bell }, // Placeholder for future explore functionality
  { label: "CTF events", href: "/ctfs", icon: Flag },
  { label: "Teams", href: "/team", icon: UserRoundGroup },
  { label: "Profile", href: "/profile", icon: UserRound },
  { label: "Settings", href: "/profile/settings", icon: Settings },
];

export function AppSidebar({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const labelClass = cn(!mobile && "md:hidden xl:inline");

  return (
    <Sidebar collapsible="none" className="w-full!">
      <SidebarHeader className="px-3 pt-6 pb-8">
        <Link href="/" aria-label="ft_transcendence home" onClick={() => setOpenMobile(false)} className="flex min-h-10 items-center gap-3 rounded-lg px-3 font-mono text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Terminal aria-hidden="true" className="size-6 shrink-0" />
          <span className={labelClass}>ft_transcendence<span className="text-muted-foreground">_</span></span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupContent>
            <nav aria-label="Primary navigation">
              <SidebarMenu className="gap-2">
                {navigation.map(({ label, href, icon: Icon }) => {
                  const active = pathname === href || (href !== "/profile" && pathname.startsWith(`${href}/`));
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton render={<Link href={href} />} isActive={active} aria-current={active ? "page" : undefined} aria-label={label} title={label} onClick={() => setOpenMobile(false)} className="app-nav-link">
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
        <div className="px-3 pt-5">
          <Button render={<Link href="/dashboard/posts/create" />} nativeButton={false} size="lg" className="h-12 w-full rounded-full" aria-label="Write a post" onClick={() => setOpenMobile(false)}>
            <PenLine data-icon="inline-start" /><span className={labelClass}>Write a post</span>
          </Button>
        </div>
      </SidebarContent>
      <SidebarFooter className="gap-4 px-3 py-6">
        <SidebarAccountMenu mobile={mobile} />
      </SidebarFooter>
    </Sidebar>
  );
}
