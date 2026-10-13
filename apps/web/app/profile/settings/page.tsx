'use client'
import Image from "next/image";

import { AppShell } from "@/components/app-shell";
import { useEffect, useState } from "react";
import submitTheImage from "../components/imageInput" 
import { Span } from "next/dist/trace";
import { API_URL } from "@/lib/api";
import router, { useRouter } from "next/navigation";
function ToggleRow({ id, title, description, checked = false }: { id: string; title: string; description: string; checked?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-5 py-3.5">
      <div className="min-w-0"><label htmlFor={id} className="text-sm font-medium text-fg">{title}</label><p className="mt-1 text-xs leading-5 text-fg-muted">{description}</p></div>
      <label className="toggle" aria-label={title}><input id={id} name={id} type="checkbox" defaultChecked={checked} /><span /></label>
    </div>
  );
}

function SectionHeading({ id, index, eyebrow, title, description }: { id: string; index: string; eyebrow: string; title: string; description: string }) {
  return (
    <div className="mb-6 grid gap-4 border-b border-border pb-5 sm:grid-cols-[54px_1fr]">
      <span className="font-display text-4xl font-semibold text-accent">{index}</span>
      <div><p className="font-mono text-[8px] uppercase tracking-[.13em] text-fg-muted">{eyebrow}</p><div className="mt-1 flex flex-col justify-between gap-1 sm:flex-row sm:items-end sm:gap-5"><h2 id={id} className="font-display text-2xl font-semibold uppercase tracking-[-.015em]">{title}</h2><p className="text-xs text-fg-muted">{description}</p></div></div>
    </div>
  );
}
type User = { 
  id:string;
  userName: string;
  email:string;

}
const profileSections = [
  ["account", "Account"],
  ["profile", "Public profile"],
  ["notifications", "Notifications"],
  ["privacy", "Privacy & security"],
];

export default function SettingsPage() {
  const [image, setImage] = useState(false);
  const [error, setError] = useState(null );
  const [upload, setUpload] = useState(false);
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]; 
        // submitTheImage({file, setError, setUpload});
    };
  useEffect(() => {
    fetch(`${API_URL}/auth/me`, { credentials: "include" })
      .then((response) => { if (!response.ok) throw new Error("Unauthenticated"); return response.json() as Promise<User>; })
      .then(setUser)
      .catch(() => router.replace("/login"));
  }, [router]);
  console.log(user);
  return (
    <AppShell action={<a href="/dashboard" className="button-quiet">Return to feed</a>}>
      <main className="site-grid min-h-[calc(100dvh-64px)]">
        <div className="page-enter mx-auto w-[min(100%-2rem,1160px)] py-7 sm:py-10">
          <header className="mb-8 grid gap-6 border-b border-border pb-7 md:grid-cols-[1fr_auto] md:items-end">
            <div><div className="flex items-center gap-3"><span className="status-dot" /><p className="mono-label text-signal">Identity node / Authenticated</p></div><h1 className="display-title mt-4 text-6xl sm:text-7xl">Identity control</h1><p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">Manage your public signal, account preferences, and access posture from one control surface.</p></div>
            <div className="hidden items-center gap-3 border border-border bg-surface px-4 py-3 sm:flex"><div className="text-right"><p className="font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted">Security posture</p><p className="mt-1 text-xs text-signal">Standard / Review advised</p></div><div className="grid size-9 place-items-center border border-[#4d342f] bg-accent-soft font-mono text-xs text-accent">72</div></div>
          </header>

          <form action="/profile" method="POST" className="grid items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
            <aside className="surface overflow-hidden md:sticky md:top-[84px]" aria-label="Profile settings navigation">
              <div className="border-b border-border p-5">
                <div className="flex items-center gap-3">

                  <div className="relative"><Image src="/zoro.webp"  alt="Current profile avatar for zel-yama" width={52} height={52} className="size-[52px] border border-border-strong object-cover grayscale" /><span className="absolute -bottom-1 -right-1 size-3 border-2 border-surface bg-signal" aria-label="Online" /></div>
                
                  <div className="min-w-0"><p className="truncate font-display text-xl font-semibold uppercase">zel-yama</p><p className="truncate font-mono text-[8px] text-fg-muted">NODE / 7A-291F</p></div>
                </div>
              </div>
              <nav className="flex gap-1 overflow-x-auto p-2 md:block" aria-label="Settings sections">
                {profileSections.map(([href, label], index) => <a key={href} href={`#${href}`} className="group flex shrink-0 items-center justify-between border-l border-transparent px-3 py-2.5 font-mono text-[9px] uppercase tracking-[.06em] text-fg-muted transition-colors hover:border-accent hover:bg-surface-hover hover:text-fg"><span><span className="mr-2 text-accent">0{index + 1}</span>{label}</span><span className="hidden opacity-0 transition-opacity group-hover:opacity-100 md:inline">→</span></a>)}
              </nav>
              <div className="hidden border-t border-border p-4 font-mono text-[8px] uppercase leading-4 tracking-[.06em] text-fg-muted md:block">Changes update your public Transcendence identity.</div>
            </aside>

            <div className="min-w-0 space-y-4">
              <section id="account" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="account-heading">
                <SectionHeading id="account-heading" index="01" eyebrow="Credentials / Primary" title="Account" description="Sign-in details and profile image" />
                <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex items-center gap-4"><Image src="/zoro.webp" alt="Current profile avatar for zel-yama" width={68} height={68} className="size-[68px] border border-border-strong object-cover grayscale" /><div><h3 className="text-sm font-medium">Profile image</h3><p className="mt-1 max-w-xs text-xs leading-5 text-fg-muted">JPG, PNG, or WebP · 2 MB maximum.</p></div></div>
                 <div className="flex items-center gap-4 w-full  sm:grid-cols-[1fr_auto] sm:items-center ">
                  <input type="file" className="absolute  w-29 opacity-0 "   /> <span  className="button-secondary" >Replace image</span>
                  { !error && ( <span>error</span>)}
                  { upload && (<span>✓ Photo uploaded successfully</span>) }
                 </div>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="field"><label htmlFor="Email">Email address</label><input type="email" name="Email" id="Email" autoComplete="email" placeholder="you@example.com" /></div><div className="field"><label htmlFor="username">Operator handle</label><input type="text" name="username" id="username" autoComplete="username" placeholder="zel-yama" /></div></div>
                <details className="group mt-4 border border-border bg-[#080b09]">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-mono text-[9px] font-medium uppercase tracking-[.06em] text-fg-secondary transition-colors hover:text-fg">Rotate passphrase <span className="text-accent transition-transform group-open:rotate-45">＋</span></summary>
                  <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-3"><div className="field"><label htmlFor="Password">Current</label><input type="password" name="password" id="Password" autoComplete="current-password" placeholder="Current passphrase" /></div><div className="field"><label htmlFor="new-password">New</label><input type="password" name="new_password" id="new-password" autoComplete="new-password" placeholder="12+ characters" /></div><div className="field"><label htmlFor="confirm-password">Confirm</label><input type="password" name="confirm_password" id="confirm-password" autoComplete="new-password" placeholder="Repeat passphrase" /></div></div>
                </details>
              </section>

              <section id="profile" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="profile-heading">
                <SectionHeading id="profile-heading" index="02" eyebrow="Presence / Public" title="Public profile" description="Visible to community members" />
                <div className="grid gap-4 sm:grid-cols-2"><div className="field"><label htmlFor="displayed">Display name</label><input type="text" name="displayed_name" id="displayed" placeholder="Your public name" /></div><div className="field"><label htmlFor="country">Operating region</label><select name="country" id="country" defaultValue="Morocco"><option>Morocco</option><option>France</option><option>United Kingdom</option><option>United States</option><option>Other</option></select></div><div className="field sm:col-span-2"><label htmlFor="team">Team assignment</label><input name="team" id="team" type="text" placeholder="Your team name" /></div><div className="field sm:col-span-2"><div className="flex items-center justify-between"><label htmlFor="bio">Operator brief</label><span className="font-mono text-[8px] text-fg-muted">0 / 280</span></div><textarea name="bio" id="bio" placeholder="What do you work on? What should people ask you about?" maxLength={280} /></div></div>
              </section>

              <section id="notifications" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="notifications-heading">
                <SectionHeading id="notifications-heading" index="03" eyebrow="Signal / Routing" title="Notifications" description="Choose what deserves your attention" />
                <div className="grid gap-x-7 divide-y divide-border sm:grid-cols-2 sm:[&>*:nth-child(2)]:border-t-0"><ToggleRow id="email-notifications" title="Intelligence digest" description="Important network activity in one concise email." checked /><ToggleRow id="push-notifications" title="Priority alerts" description="Time-sensitive replies and invitations." /><ToggleRow id="ctf-reminders" title="CTF countdowns" description="A reminder before followed events begin." checked /><ToggleRow id="team-alerts" title="Team assignments" description="Requests and membership updates." checked /></div>
              </section>

              <section id="privacy" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="privacy-heading">
                <SectionHeading id="privacy-heading" index="04" eyebrow="Access / Defense" title="Privacy & security" description="Visibility and account protection" />
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_1fr]"><div className="field"><label htmlFor="visibility">Profile visibility</label><select name="visibility" id="visibility"><option value="public">Public — anyone can view</option><option value="friends">Connections only</option></select></div><div className="signal-panel border p-4"><div className="flex items-center justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[.05em] text-fg">Two-factor authentication</p><p className="mt-1 text-[10px] text-fg-muted">Add a second verification layer.</p></div><button type="button" className="button-secondary">Configure</button></div></div></div>
                <div className="mt-4 divide-y divide-border"><ToggleRow id="show-email" title="Expose email address" description="Let community members see your email address." /><ToggleRow id="show-activity" title="Publish recent activity" description="Display your posts and event activity." checked /></div>
              </section>

              <div className="sticky bottom-3 z-10 flex flex-col-reverse items-stretch justify-between gap-3 border border-border bg-[rgb(13_17_15/.9)] p-3 shadow-[0_16px_50px_rgb(0_0_0/.46)] backdrop-blur-xl sm:flex-row sm:items-center">
                <button type="button" className="button-quiet justify-start text-danger hover:bg-danger-soft">Delete identity</button>
                <div className="flex gap-2"><a href="/dashboard" className="button-secondary flex-1 sm:flex-none">Discard</a><button type="submit" className="button-primary flex-1 sm:flex-none">Commit changes</button></div>
              </div>
            </div>
          </form>
        </div>
      </main>
    </AppShell>
  );
}
