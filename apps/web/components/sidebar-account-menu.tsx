"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { LogOut, MoreHorizontal, Settings, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSidebar } from "@/components/ui/sidebar";
import { useApiResource } from "@/hooks/use-api-resource";
import { API_URL } from "@/lib/api";
import { logoutSession } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type Account = { username: string };
type Profile = { name: string | null; lastName: string | null; imageUrl: string | null };

export function SidebarAccountMenu({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const account = useApiResource<Account>("/auth/me");
  const profile = useApiResource<Profile>(account.data ? "/profile/me" : null);
  const [signingOut, setSigningOut] = useState(false);
  const logoutPending = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const name = [profile.data?.name, profile.data?.lastName].filter(Boolean).join(" ") || account.data?.username || "My account";
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const image = profile.data?.imageUrl;
  const avatarUrl = image ? (/^(https?:\/\/|\/)/.test(image) ? image : `${API_URL}/avatar/${encodeURIComponent(image)}`) : undefined;

  async function logout() {
    if (logoutPending.current) return;
    logoutPending.current = true;
    setSigningOut(true);
    setError(null);
    try {
      await logoutSession();
      setOpenMobile(false);
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
      logoutPending.current = false;
      setSigningOut(false);
    }
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Open account menu for ${name}`}
        className="flex w-full min-w-0 items-center gap-3 rounded-full p-2 text-left transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-ring data-open:bg-white/10"
      >
        <Avatar size="lg">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback>{account.data ? initials : <UserRound aria-hidden="true" className="size-5" />}</AvatarFallback>
        </Avatar>
        <span className={cn("min-w-0 flex-1", !mobile && "md:hidden xl:block")}>
          <span className="block truncate text-sm font-semibold">{name}</span>
          {account.data && <span className="block truncate text-xs text-muted-foreground">@{account.data.username}</span>}
        </span>
        <MoreHorizontal aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground", !mobile && "md:hidden xl:block")} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={8} className="dark app-theme isolate z-[60]">
          <Menu.Popup aria-label="Account" className="w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-popover/95 p-2 text-popover-foreground shadow-xl outline-none backdrop-blur-xl">
            <div className="border-b border-border px-3 py-2">
              <p className="truncate text-sm font-semibold">{name}</p>
              {account.data && <p className="truncate text-xs text-muted-foreground">@{account.data.username}</p>}
            </div>
            {[
              { label: "Profile", href: "/profile", icon: UserRound },
              { label: "Settings", href: "/profile/settings", icon: Settings },
            ].map(({ label, href, icon: Icon }) => (
              <Menu.Item
                key={href}
                render={<Link href={href} />}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setOpenMobile(false)}
                className="mt-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-highlighted:bg-white/10"
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </Menu.Item>
            ))}
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item
              disabled={signingOut}
              closeOnClick={false}
              onClick={logout}
              aria-describedby={error ? errorId : undefined}
              className="mt-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-highlighted:bg-white/10 data-disabled:cursor-wait data-disabled:opacity-50"
            >
              <LogOut aria-hidden="true" className="size-4" />
              {signingOut ? "Signing out…" : "Sign out"}
            </Menu.Item>
            {error && <p id={errorId} role="alert" className="px-3 py-2 text-sm text-destructive">{error}</p>}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
