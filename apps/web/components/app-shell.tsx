import Link from "next/link";
import type { ReactNode } from "react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Transcendence home">
      <span className="brand-mark" aria-hidden="true"><span /></span>
      {!compact && <span>transcendence</span>}
    </Link>
  );
}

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
            <Link href="/profile/search">Search</Link>
          </nav>
          <div className="app-header__action">{action}</div>
        </div>
      </header>
      {children}
    </div>
  );
}
