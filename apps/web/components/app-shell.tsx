"use client";

import Image from "next/image";
import { authClient } from "@/lib/auth-client";
import { usePathname, useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CommunitySidebar, useCommunityOverview } from "@/components/community-sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export { BrandMark } from "@/components/brand-mark";

type AppShellProps = {
  children: ReactNode;
};

function ShellContent({ children }: AppShellProps) {
  const pathname = usePathname();
  const { openMobile, setOpenMobile } = useSidebar();
  const [exploreOpen, setExploreOpen] = useState(false);
  const community = useCommunityOverview();
  const pageTitle = pathname.startsWith("/ctfs") ? "CTF events" : pathname.startsWith("/team") ? "Teams" : pathname.startsWith("/profile/settings") ? "Settings" : pathname.startsWith("/profile") ? "Profile" : "Home";

  return (
    <>
      <aside className="app-shell-navigation" aria-label="Main navigation">
        <AppSidebar />
      </aside>
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" className="dark app-theme w-72! max-w-[calc(100vw-1rem)] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Find your feed, CTFs, teams, and profile.</SheetDescription>
          </SheetHeader>
          <AppSidebar mobile />
        </SheetContent>
      </Sheet>
      <div id="app-content" tabIndex={-1} className="flex min-w-0 flex-col border-x border-border/60 bg-background/90 outline-none">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <SidebarTrigger className="md:hidden" aria-label="Open navigation" />
          <p className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">{pageTitle}</p>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Explore CTFs and teams" onClick={() => setExploreOpen(true)}><Compass /></Button>
        </header>
        {children}
      </div>
      <aside className="app-shell-discovery" aria-label="Community discovery"><CommunitySidebar {...community} /></aside>
      <Sheet open={exploreOpen} onOpenChange={setExploreOpen}>
        <SheetContent className="dark app-theme w-96! max-w-[calc(100vw-1rem)] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Explore the community</SheetTitle>
            <SheetDescription>Your next challenge. Your next crew.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6"><CommunitySidebar {...community} /></div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const authenticated = !!session?.user.emailVerified;

  useEffect(() => {
    if (!isPending && !authenticated) router.replace("/login");
  }, [authenticated, isPending, router]);

  if (isPending || !authenticated) {
    return (
      <main className="grid min-h-[100dvh] place-items-center">
        <p role="status" className="text-fg-secondary">Checking your session…</p>
      </main>
    );
  }

  return (
    <div className="dark app-theme relative isolate min-h-dvh bg-background font-sans text-foreground">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 blur-md">
        <Image src="/images/haze.jpg" alt="" fill sizes="100vw" className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-linear-to-b from-background/30 via-background/55 to-background/90" />
      </div>
      <a href="#app-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <SidebarProvider className="app-shell-grid">
        <ShellContent>{children}</ShellContent>
      </SidebarProvider>
    </div>
  );
}
