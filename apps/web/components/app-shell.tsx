// import Link from "next/link";
// import type { ReactNode } from "react";

// export function BrandMark({ compact = false }: { compact?: boolean }) {
//   return (
//     <Link href="/" className="brand" aria-label="Transcendence home">
//       <span className="brand-mark" aria-hidden="true"><span /></span>
//       {!compact && <span>transcendence</span>}
//     </Link>
//   );
// }

// export function AppShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
//   return (
//     <div className="app-frame">
//       <header className="app-header">
//         <div className="app-header__inner">
//           <BrandMark />
//           <nav className="app-nav" aria-label="Primary navigation">
//             <Link href="/dashboard">Feed</Link>
//             <Link href="/dashboard#ctfs" className="desktop-nav-item">CTFs</Link>
//             <Link href="/team" >Teams</Link>
//             <Link href="/profile/settings">Settings</Link>
//           </nav>
//           <div className="app-header__action">{action}</div>
//         </div>
//       </header>
//       {children}
//     </div>
//   );
// }

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Flag,
  House,
  Menu,
  Settings,
  Terminal,
  Users,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Feed", href: "/dashboard", icon: House },
  { label: "CTFs", href: "/ctfs", icon: Flag },
  { label: "Teams", href: "/team", icon: Users },
  { label: "Settings", href: "/profile/settings", icon: Settings },
];

export function BrandMark({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Transcendence home"
      className="group inline-flex shrink-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-linear-to-br from-primary/20 to-primary/5 text-primary shadow-sm transition-colors group-hover:border-primary/60 group-hover:bg-primary/15"
      >
        <Terminal className="size-6" />
      </span>

      {!compact && (
        <span className="hidden flex-col sm:flex">
          <span className="text-lg leading-tight font-bold tracking-tight">
            transcendence<span className="text-primary">.</span>
          </span>
          <span className="mt-1 text-xs font-medium tracking-wide text-muted-foreground">
            Security community
          </span>
        </span>
      )}
    </Link>
  );
}

function NavigationLinks({
  vertical = false,
  onNavigate,
}: {
  vertical?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return navigation.map(({ label, href, icon: Icon }) => {
    const active =
      pathname === href || pathname.startsWith(`${href}/`);

    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "relative h-11 gap-2.5 rounded-xl px-4 font-medium",
          "transition-colors motion-reduce:transition-none",
          active
            ? "bg-primary/10 text-primary ring-1 ring-primary/25 ring-inset hover:bg-primary/15 hover:text-primary"
            : "text-muted-foreground hover:bg-primary/5 hover:text-foreground",
          vertical && "h-12 w-full justify-start",
        )}
      >
        <Icon aria-hidden="true" className="size-4" />

        <span>{label}</span>

        {active && (
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full bg-primary",
              vertical ? "ml-auto" : "ml-1",
            )}
          />
        )}
      </Link>
    );
  });
}

export function AppShell({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 isolate w-full border-b border-border bg-background shadow-sm">
        {/* Decorative accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-primary/5 via-transparent to-primary/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/60 to-transparent"
        />

        {/* Full-width header */}
        <div className="grid min-h-20 w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 py-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-10">
          <div className="min-w-0">
            <BrandMark />
          </div>

          {/* Centered desktop navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-sm lg:flex"
          >
            <NavigationLinks />
          </nav>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-3">
            {action}

            {/* Mobile navigation */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open navigation"
                    className="size-11 shrink-0 rounded-xl border-border bg-card lg:hidden"
                  />
                }
              >
                <Menu aria-hidden="true" className="size-5" />
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-80 max-w-[calc(100vw-1rem)] border-border bg-background"
              >
                <SheetHeader className="border-b border-border bg-linear-to-br from-primary/10 to-transparent p-6">
                  <span
                    aria-hidden="true"
                    className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary"
                  >
                    <Terminal className="size-6" />
                  </span>

                  <SheetTitle className="text-xl tracking-tight">
                    transcendence
                    <span className="text-primary">.</span>
                  </SheetTitle>

                  <SheetDescription>
                    Your community. Your next challenge.
                  </SheetDescription>
                </SheetHeader>

                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col gap-2 p-4"
                >
                  <NavigationLinks
                    vertical
                    onNavigate={() => setMenuOpen(false)}
                  />
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}