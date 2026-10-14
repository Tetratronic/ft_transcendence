import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";

export { BrandMark };

export function AppShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="app-frame">
      <header className="app-header">
        <div className="app-header__inner">
          <BrandMark />
          <nav className="app-nav" aria-label="Primary navigation">
            <Link href="/dashboard">Feed</Link>
            <Link href="/dashboard#ctfs" className="desktop-nav-item">CTFs</Link>
            <Link href="/team" >Teams</Link>
            <Link href="/profile/settings">Settings</Link>
          </nav>
          <div className="app-header__action">{action}</div>
        </div>
      </header>
      {children}
    </div>
  );
}
