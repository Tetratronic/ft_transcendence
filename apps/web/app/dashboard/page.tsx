"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { API_URL } from "@/lib/api";

type User = { username: string; email: string | null; twoFactorEnabled: boolean };
type IconName = "comment" | "spark" | "bookmark" | "plus" | "arrow" | "shield" | "signal";


const posts = [
  {
    id: "INT-2841",
    author: "Mina Rahal",
    handle: "heapweather",
    initials: "MR",
    time: "24m",
    topic: "Web exploitation",
    body: "The parser differential in last night’s challenge came from URL normalization before the signature check. I wrote up the failing assumptions and two reliable test cases.",
    code: "decode(path) != verify(path)",
    replies: 7,
    reactions: 19,
    confidence: "Reproduced",
  },
  {
    id: "TEAM-091",
    author: "Leon Matsuda",
    handle: "nullroute",
    initials: "LM",
    time: "1h",
    topic: "Team finder",
    body: "Looking for one reverse engineer and one cryptography player for Hack The Boo. We’re UTC+1, practice Tuesday and Thursday evenings, and care more about clean notes than leaderboard position.",
    code: null,
    replies: 11,
    reactions: 26,
    confidence: "2 roles open",
  },
];

const events = [
  { date: "18", month: "OCT", name: "Hack The Boo", meta: "Jeopardy · 14 following" },
  { date: "02", month: "NOV", name: "BlueHens CTF", meta: "Hybrid · 8 following" },
  { date: "16", month: "NOV", name: "CyberSpace CTF", meta: "Jeopardy · 11 following" },
];

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    comment: <path d="M20 15a4 4 0 0 1-4 4H8l-4 3v-7a4 4 0 0 1-1-2.65V8a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z" />,
    spark: <><path d="m12 3-1.5 5.5L5 10l5.5 1.5L12 17l1.5-5.5L19 10l-5.5-1.5Z" /><path d="m5 3-.5 2L2.5 5.5l2 .5L5 8l.5-2 2-.5-2-.5Z" /></>,
    bookmark: <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.5L6 21Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    shield: <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Zm-3-10 2 2 4-4" />,
    signal: <><path d="M4 16.5a11 11 0 0 1 16 0" /><path d="M7.5 13a6 6 0 0 1 9 0" /><path d="M11 9.5a2 2 0 0 1 2 0" /><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" /></>,
  };

  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function FeedAction({ icon, children, label }: { icon: IconName; children?: ReactNode; label: string }) {
  return <button type="button" aria-label={label} className="inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[9px] uppercase tracking-[.06em] text-fg-muted transition-[color,background,transform] duration-150 active:scale-[.97] hover:bg-surface-hover hover:text-fg"><Icon name={icon} />{children}</button>;
}

const posts = [
  {
    id: "INT-2841",
    author: "Mina Rahal",
    handle: "heapweather",
    initials: "MR",
    time: "24m",
    topic: "Web exploitation",
    body: "The parser differential in last night’s challenge came from URL normalization before the signature check. I wrote up the failing assumptions and two reliable test cases.",
    code: "decode(path) != verify(path)",
    replies: 7,
    reactions: 19,
    confidence: "Reproduced",
  },
  {
    id: "TEAM-091",
    author: "Leon Matsuda",
    handle: "nullroute",
    initials: "LM",
    time: "1h",
    topic: "Team finder",
    body: "Looking for one reverse engineer and one cryptography player for Hack The Boo. We’re UTC+1, practice Tuesday and Thursday evenings, and care more about clean notes than leaderboard position.",
    code: null,
    replies: 11,
    reactions: 26,
    confidence: "2 roles open",
  },
];

const events = [
  { date: "18", month: "OCT", name: "Hack The Boo", meta: "Jeopardy · 14 following" },
  { date: "02", month: "NOV", name: "BlueHens CTF", meta: "Hybrid · 8 following" },
  { date: "16", month: "NOV", name: "CyberSpace CTF", meta: "Jeopardy · 11 following" },
];

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    comment: <path d="M20 15a4 4 0 0 1-4 4H8l-4 3v-7a4 4 0 0 1-1-2.65V8a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z" />,
    spark: <><path d="m12 3-1.5 5.5L5 10l5.5 1.5L12 17l1.5-5.5L19 10l-5.5-1.5Z" /><path d="m5 3-.5 2L2.5 5.5l2 .5L5 8l.5-2 2-.5-2-.5Z" /></>,
    bookmark: <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.5L6 21Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    shield: <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Zm-3-10 2 2 4-4" />,
    signal: <><path d="M4 16.5a11 11 0 0 1 16 0" /><path d="M7.5 13a6 6 0 0 1 9 0" /><path d="M11 9.5a2 2 0 0 1 2 0" /><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" /></>,
  };

  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function FeedAction({ icon, children, label }: { icon: IconName; children?: ReactNode; label: string }) {
  return <button type="button" aria-label={label} className="inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[9px] uppercase tracking-[.06em] text-fg-muted transition-[color,background,transform] duration-150 active:scale-[.97] hover:bg-surface-hover hover:text-fg"><Icon name={icon} />{children}</button>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/auth/me`, { credentials: "include" })
      .then((response) => { if (!response.ok) throw new Error("Unauthenticated"); return response.json() as Promise<User>; })
      .then(setUser)
      .catch(() => router.replace("/login"));
  }, [router]);

  async function logout() {
    await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <AppShell action={<button type="button" onClick={logout} className="button-quiet">Disconnect</button>}>
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,1240px)] py-7 sm:py-10">
          <header className="grid gap-7 border-b border-border pb-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="mb-3 flex items-center gap-3"><span className="status-dot" /><p className="mono-label text-signal">Node authenticated / Network online</p></div>
              <h1 id="feed-title" className="display-title text-5xl sm:text-6xl">Good morning, <span className="text-accent">{user?.username ?? "operator"}.</span></h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">Your field brief is ready. Two research threads and three upcoming events have moved since your last session.</p>
            </div>
            <div className="grid grid-cols-3 gap-px bg-border">
              {[["Signal", "98%"], ["Updates", "42"], ["Teams", "12"]].map(([label, value]) => <div key={label} className="min-w-20 bg-surface px-4 py-3 text-right"><p className="font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted">{label}</p><p className="mt-1 font-display text-2xl font-semibold">{value}</p></div>)}
            </div>
          </header>

          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
            <section aria-labelledby="feed-title" className="min-w-0">
              <div className="surface mb-5 overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-4 py-2.5"><p className="mono-label">Transmit to network</p><span className="font-mono text-[8px] uppercase tracking-[.1em] text-signal">Channel open</span></div>
                <div className="p-4 sm:p-5">
                  <div className="flex gap-3.5">
                    <div className="grid size-10 shrink-0 place-items-center border border-border-strong bg-surface-raised font-mono text-[10px] font-semibold text-accent">{user?.username?.slice(0, 2).toUpperCase() ?? "OP"}</div>
                    <label htmlFor="new-post" className="sr-only">Start a new post</label>
                    <textarea id="new-post" className="min-h-[72px] w-full resize-none border-0 bg-transparent px-0 py-1 text-[.95rem] leading-6 text-fg outline-none placeholder:text-fg-muted" placeholder="Share a finding, ask a precise question, or assemble a team…" />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                    <div className="flex items-center gap-2 text-[10px] text-fg-muted"><span className="border border-border px-1.5 py-0.5 font-mono text-[8px]">MD</span><span className="hidden sm:inline">Markdown and code blocks supported</span></div>
                    <button type="button" className="button-primary"><Icon name="plus" />Publish brief</button>
                  </div>
                </div>
              </div>

              <div className="mb-3 flex items-end justify-between gap-4 px-1">
                <div><p className="mono-label">Community intelligence</p><div className="mt-2 flex items-center gap-5 text-sm font-medium"><button type="button" className="border-b border-accent pb-1 text-fg">Latest</button><button type="button" className="pb-1 text-fg-muted transition-colors hover:text-fg">Following</button></div></div>
                <span className="font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted">42 signals / 24h</span>
              </div>

              <div className="space-y-3">
                {posts.map((post) => (
                  <article key={post.handle} className="surface overflow-hidden">
                    <div className="flex items-center justify-between border-b border-border bg-white/[.012] px-4 py-2 font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted sm:px-5"><span>{post.id} / {post.topic}</span><span className="text-signal">● {post.confidence}</span></div>
                    <div className="p-4 sm:p-5">
                      <header className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid size-10 shrink-0 place-items-center border border-border-strong bg-[linear-gradient(145deg,var(--surface-raised),var(--accent-soft))] font-mono text-[10px] font-semibold text-accent" aria-hidden="true">{post.initials}</div>
                          <div className="min-w-0"><div className="flex flex-wrap items-baseline gap-x-2"><h2 className="truncate text-sm font-semibold">{post.author}</h2><span className="truncate font-mono text-[9px] text-fg-muted">@{post.handle}</span></div><p className="mt-0.5 font-mono text-[8px] uppercase tracking-[.08em] text-fg-muted">Transmitted {post.time} ago</p></div>
                        </div>
                        <button type="button" aria-label="More options" className="grid size-9 place-items-center text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg">•••</button>
                      </header>
                      <p className="mt-5 max-w-[76ch] text-[.94rem] leading-7 text-fg-secondary">{post.body}</p>
                      {post.code && <pre className="relative mt-4 overflow-x-auto border-l-2 border-accent bg-[#070a08] px-4 py-3 font-mono text-xs text-accent"><code>{post.code}</code></pre>}
                      <footer className="mt-5 flex items-center border-t border-border pt-3">
                        <FeedAction icon="comment" label={`${post.replies} replies`}>{post.replies}</FeedAction>
                        <FeedAction icon="spark" label={`${post.reactions} people found this useful`}>{post.reactions}</FeedAction>
                        <span className="flex-1" />
                        <FeedAction icon="bookmark" label="Save post" />
                      </footer>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside className="space-y-4 lg:sticky lg:top-[84px]" aria-label="Community overview">
              <section className="surface overflow-hidden p-4">
                <div className="flex items-center justify-between"><div><p className="mono-label">Network proximity</p><h2 className="mt-1 font-display text-2xl font-semibold uppercase">Your signal</h2></div><Icon name="signal" /></div>
                <div className="mx-auto mt-4 w-32"><div className="radar"><span className="radar-node radar-node--one" /><span className="radar-node radar-node--three" /></div></div>
                <div className="mt-4 grid grid-cols-2 gap-px bg-border font-mono text-[8px] uppercase tracking-[.08em]"><div className="bg-bg p-2.5"><p className="text-fg-muted">Peers online</p><p className="mt-1 text-signal">128 active</p></div><div className="bg-bg p-2.5"><p className="text-fg-muted">Avg response</p><p className="mt-1 text-fg">04 min</p></div></div>
              </section>

              <section id="ctfs" className="surface overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-4 py-3.5"><div><p className="mono-label">Event watchlist</p><h2 className="mt-1 text-sm font-semibold">Upcoming CTFs</h2></div><a href="#" aria-label="View all CTFs" className="p-1.5 text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"><Icon name="arrow" /></a></div>
                <div className="p-1.5">{events.map((ctf) => <a key={ctf.name} href="#" className="group flex items-center gap-3 p-2.5 transition-colors hover:bg-surface-hover"><div className="grid size-10 shrink-0 place-items-center border border-border bg-[#080b09] text-center"><span className="block font-display text-lg font-semibold leading-none">{ctf.date}</span><span className="block font-mono text-[7px] leading-none text-accent">{ctf.month}</span></div><div className="min-w-0"><p className="truncate text-xs font-medium text-fg">{ctf.name}</p><p className="mt-0.5 truncate text-[10px] text-fg-muted">{ctf.meta}</p></div></a>)}</div>
              </section>

              <section id="teams" className="surface p-4">
                <div className="flex items-center justify-between"><div><p className="mono-label">Open assignments</p><h2 className="mt-1 text-sm font-semibold">Teams recruiting</h2></div><span className="bg-accent-soft px-2 py-1 font-mono text-[8px] text-accent">12 open</span></div>
                <div className="mt-3 divide-y divide-border"><a href="#" className="flex items-center justify-between py-3 text-xs transition-colors hover:text-accent"><span><strong className="block font-medium">Heap Sprayers</strong><span className="mt-0.5 block text-[10px] text-fg-muted">Pwn · Crypto</span></span><Icon name="arrow" /></a><a href="#" className="flex items-center justify-between py-3 text-xs transition-colors hover:text-accent"><span><strong className="block font-medium">Packet Garden</strong><span className="mt-0.5 block text-[10px] text-fg-muted">Reverse engineering</span></span><Icon name="arrow" /></a></div>
                <button type="button" className="button-secondary mt-2 w-full">Browse team board</button>
              </section>

              <section className="signal-panel overflow-hidden border p-4">
                <div className="flex gap-3"><span className="mt-0.5 text-accent"><Icon name="shield" /></span><div><p className="text-xs font-semibold">Security posture</p><p className="mt-1 text-[11px] leading-4 text-fg-muted">Two-factor authentication is {user?.twoFactorEnabled ? "active on this identity" : "not yet configured"}.</p><Link href="/profile/settings#privacy" className="mt-3 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[.05em] text-accent hover:text-accent-strong">Review access <Icon name="arrow" /></Link></div></div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
