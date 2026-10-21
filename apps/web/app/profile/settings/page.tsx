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

export function SectionHeading({ id, index, eyebrow, title, description }: { id: string; index: string; eyebrow: string; title: string; description: string }) {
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
  return ( // return the UI this component renders
  // AppShell = layout wrapper (navbar etc.); "action" prop adds a link to it
  <AppShell action={<a href="/dashboard" className="button-quiet">Return to feed</a>}>
    {/* Main page area: custom grid background, at least full screen height minus 64px navbar */}
    <main className="site-grid min-h-[calc(100dvh-64px)]">
      {/* Centered container: width = 100% minus 2rem margins, max 1160px; fade-in animation */}
      <div className="page-enter mx-auto w-[min(100%-2rem,1160px)] py-7 sm:py-10">

        {/* ===== HEADER ===== */}
        {/* 2 columns on medium+ screens (title | score box), bottom border */}
        <header className="mb-8 grid gap-6 border-b border-border pb-7 md:grid-cols-[1fr_auto] md:items-end">
          {/* Left column wrapper */}
          <div>
            {/* Row: status dot + small label */}
            <div className="flex items-center gap-3">
              {/* Small glowing dot (custom class) */}
              <span className="status-dot" />
              {/* Small monospace label in "signal" (green) color */}
              <p className="mono-label text-signal">Identity node / Authenticated</p>
            </div>
            {/* Big page title */}
            <h1 className="display-title mt-4 text-6xl sm:text-7xl">Identity control</h1>
            {/* Short description under the title */}
            <p className="mt-3 max-w-xl text-sm leading-6 text-fg-secondary">Manage your public signal, account preferences, and access posture from one control surface.</p>
          </div>

          {/* Right column: security score box, hidden on mobile */}
          <div className="hidden items-center gap-3 border border-border bg-surface px-4 py-3 sm:flex">
            {/* Text block aligned right */}
            <div className="text-right">
              {/* Tiny label */}
              <p className="font-mono text-[8px] uppercase tracking-[.1em] text-fg-muted">Security posture</p>
              {/* Status text */}
              <p className="mt-1 text-xs text-signal">Standard / Review advised</p>
            </div>
            {/* Square badge showing hardcoded score 72 */}
            <div className="grid size-9 place-items-center border border-[#4d342f] bg-accent-soft font-mono text-xs text-accent">72</div>
          </div>
        </header>

        {/* ===== FORM: everything inside is submitted together via POST to /profile ===== */}
        {/* Grid: 230px sidebar + flexible content column on medium+ screens */}
        <form action="/profile" method="POST" className="grid items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)]">

          {/* ===== SIDEBAR ===== */}
          {/* Card that sticks 84px from top while scrolling (desktop); aria-label for screen readers */}
          <aside className="surface overflow-hidden md:sticky md:top-[84px]" aria-label="Profile settings navigation">
            {/* User info block with bottom border */}
            <div className="border-b border-border p-5">
              {/* Row: avatar + name */}
              <div className="flex items-center gap-3">
                {/* Relative wrapper so the online dot can be positioned on the avatar */}
                <div className="relative">
                  {/* Next.js optimized image, 52x52, grayscale; alt text for accessibility */}
                  <Image src="/zoro.webp" alt="Current profile avatar for zel-yama" width={52} height={52} className="size-[52px] border border-border-strong object-cover grayscale" />
                  {/* Green "online" dot in bottom-right corner of avatar */}
                  <span className="absolute -bottom-1 -right-1 size-3 border-2 border-surface bg-signal" aria-label="Online" />
                </div>
                {/* Text block; min-w-0 lets text truncate instead of overflowing */}
                <div className="min-w-0">
                  {/* Username, cut off with "..." if too long */}
                  <p className="truncate font-display text-xl font-semibold uppercase">zel-yama</p>
                  {/* Fake node ID, small mono text */}
                  <p className="truncate font-mono text-[8px] text-fg-muted">NODE / 7A-291F</p>
                </div>
              </div>
            </div>

            {/* Section navigation: horizontal scroll on mobile, vertical list on desktop */}
            <nav className="flex gap-1 overflow-x-auto p-2 md:block" aria-label="Settings sections">
              {/* Loop over profileSections array; destructure each item into [href, label] */}
              {profileSections.map(([href, label], index) => (
                // Anchor link to "#account", "#profile", etc. "key" is required by React for lists
                <a key={href} href={`#${href}`} className="group flex shrink-0 items-center justify-between border-l border-transparent px-3 py-2.5 font-mono text-[9px] uppercase tracking-[.06em] text-fg-muted transition-colors hover:border-accent hover:bg-surface-hover hover:text-fg">
                  {/* Left side: number + label */}
                  <span>
                    {/* Number 01, 02, 03... (index starts at 0, so +1) */}
                    <span className="mr-2 text-accent">0{index + 1}</span>{label}
                  </span>
                  {/* Arrow that appears only on hover (desktop only) */}
                  <span className="hidden opacity-0 transition-opacity group-hover:opacity-100 md:inline">→</span>
                </a>
              ))}
            </nav>
            {/* Footer note in sidebar, desktop only */}
            <div className="hidden border-t border-border p-4 font-mono text-[8px] uppercase leading-4 tracking-[.06em] text-fg-muted md:block">Changes update your public Transcendence identity.</div>
          </aside>

          {/* ===== RIGHT COLUMN: all sections ===== */}
          {/* Vertical spacing between sections; min-w-0 prevents overflow in grid */}
          <div className="min-w-0 space-y-4">

            {/* ----- SECTION 01: ACCOUNT ----- */}
            {/* id="account" is the anchor target; scroll-mt-24 leaves space at top when scrolled to */}
            <section id="account" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="account-heading">
              {/* Reusable heading component (number, eyebrow text, title, description) */}
              <SectionHeading id="account-heading" index="01" eyebrow="Credentials / Primary" title="Account" description="Sign-in details and profile image" />
              {/* Image row: 2 columns on desktop (info | upload button) */}
              <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
                {/* Left: avatar + text */}
                <div className="flex items-center gap-4">
                  {/* Larger avatar preview, 68x68 */}
                  <Image src="/zoro.webp" alt="Current profile avatar for zel-yama" width={68} height={68} className="size-[68px] border border-border-strong object-cover grayscale" />
                  <div>
                    {/* Small title */}
                    <h3 className="text-sm font-medium">Profile image</h3>
                    {/* File rules hint */}
                    <p className="mt-1 max-w-xs text-xs leading-5 text-fg-muted">JPG, PNG, or WebP · 2 MB maximum.</p>
                  </div>
                </div>
                {/* Right: upload area */}
                <div className="flex items-center gap-4 w-full sm:grid-cols-[1fr_auto] sm:items-center">
                  {/* Invisible file input (opacity-0) placed over the styled button text */}
                  <input type="file" className="absolute w-29 opacity-0" />
                  {/* Visible fake button; the user thinks they click this */}
                  <span className="button-secondary">Replace image</span>
                  {/* BUG: shows the word "error" when there is NO error */}
                  {!error && (<span>error</span>)}
                  {/* Success message, shown only when "upload" is truthy */}
                  {upload && (<span>✓ Photo uploaded successfully</span>)}
                </div>
              </div>
              {/* Email + username fields: 2 columns on desktop */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {/* Email field wrapper (custom "field" style) */}
                <div className="field">
                  {/* Label linked to input by htmlFor/id */}
                  <label htmlFor="Email">Email address</label>
                  {/* Email input; autoComplete lets the browser suggest saved emails */}
                  <input type="email" name="Email" id="Email" autoComplete="email" placeholder="you@example.com" />
                </div>
                {/* Username field wrapper */}
                <div className="field">
                  <label htmlFor="username">Operator handle</label>
                  <input type="text" name="username" id="username" autoComplete="username" placeholder="zel-yama" />
                </div>
              </div>
              {/* Collapsible block (native HTML), closed by default */}
              <details className="group mt-4 border border-border bg-[#080b09]">
                {/* Clickable header; list-none hides the default arrow */}
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-mono text-[9px] font-medium uppercase tracking-[.06em] text-fg-secondary transition-colors hover:text-fg">
                  Rotate passphrase
                  {/* "+" icon that rotates 45° into an "x" when the block is open */}
                  <span className="text-accent transition-transform group-open:rotate-45">＋</span>
                </summary>
                {/* Hidden content: 3 password fields in a row on desktop */}
                <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-3">
                  {/* Current password */}
                  <div className="field"><label htmlFor="Password">Current</label><input type="password" name="password" id="Password" autoComplete="current-password" placeholder="Current passphrase" /></div>
                  {/* New password; autoComplete="new-password" tells the browser not to autofill the old one */}
                  <div className="field"><label htmlFor="new-password">New</label><input type="password" name="new_password" id="new-password" autoComplete="new-password" placeholder="12+ characters" /></div>
                  {/* Confirm new password */}
                  <div className="field"><label htmlFor="confirm-password">Confirm</label><input type="password" name="confirm_password" id="confirm-password" autoComplete="new-password" placeholder="Repeat passphrase" /></div>
                </div>
              </details>
            </section>

            {/* ----- SECTION 02: PUBLIC PROFILE ----- */}
            <section id="profile" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="profile-heading">
              <SectionHeading id="profile-heading" index="02" eyebrow="Presence / Public" title="Public profile" description="Visible to community members" />
              {/* 2-column grid of fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Display name */}
                <div className="field"><label htmlFor="displayed">Display name</label><input type="text" name="displayed_name" id="displayed" placeholder="Your public name" /></div>
                {/* Country dropdown; defaultValue pre-selects Morocco */}
                <div className="field">
                  <label htmlFor="country">Operating region</label>
                  <select name="country" id="country" defaultValue="Morocco">
                    <option>Morocco</option>
                    <option>France</option>
                    <option>United Kingdom</option>
                    <option>United States</option>
                    <option>Other</option>
                  </select>
                </div>
                {/* Team name, spans both columns */}
                <div className="field sm:col-span-2"><label htmlFor="team">Team assignment</label><input name="team" id="team" type="text" placeholder="Your team name" /></div>
                {/* Bio field, spans both columns */}
                <div className="field sm:col-span-2">
                  {/* Row: label on left, character counter on right */}
                  <div className="flex items-center justify-between">
                    <label htmlFor="bio">Operator brief</label>
                    {/* Counter is hardcoded "0 / 280" (not live yet) */}
                    <span className="font-mono text-[8px] text-fg-muted">0 / 280</span>
                  </div>
                  {/* Textarea limited to 280 characters */}
                  <textarea name="bio" id="bio" placeholder="What do you work on? What should people ask you about?" maxLength={280} />
                </div>
              </div>
            </section>

            {/* ----- SECTION 03: NOTIFICATIONS ----- */}
            <section id="notifications" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="notifications-heading">
              <SectionHeading id="notifications-heading" index="03" eyebrow="Signal / Routing" title="Notifications" description="Choose what deserves your attention" />
              {/* 2-column grid of toggles with divider lines between them */}
              <div className="grid gap-x-7 divide-y divide-border sm:grid-cols-2 sm:[&>*:nth-child(2)]:border-t-0">
                {/* Each ToggleRow is a custom switch; "checked" = on by default */}
                <ToggleRow id="email-notifications" title="Intelligence digest" description="Important network activity in one concise email." checked />
                <ToggleRow id="push-notifications" title="Priority alerts" description="Time-sensitive replies and invitations." />
                <ToggleRow id="ctf-reminders" title="CTF countdowns" description="A reminder before followed events begin." checked />
                <ToggleRow id="team-alerts" title="Team assignments" description="Requests and membership updates." checked />
              </div>
            </section>

            {/* ----- SECTION 04: PRIVACY & SECURITY ----- */}
            <section id="privacy" className="surface scroll-mt-24 p-5 sm:p-6" aria-labelledby="privacy-heading">
              <SectionHeading id="privacy-heading" index="04" eyebrow="Access / Defense" title="Privacy & security" description="Visibility and account protection" />
              {/* 2 columns: visibility select | 2FA panel */}
              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_1fr]">
                {/* Visibility dropdown */}
                <div className="field">
                  <label htmlFor="visibility">Profile visibility</label>
                  <select name="visibility" id="visibility">
                    <option value="public">Public — anyone can view</option>
                    <option value="friends">Connections only</option>
                  </select>
                </div>
                {/* 2FA panel box */}
                <div className="signal-panel border p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[.05em] text-fg">Two-factor authentication</p>
                      <p className="mt-1 text-[10px] text-fg-muted">Add a second verification layer.</p>
                    </div>
                    {/* type="button" so it does NOT submit the form; no onClick yet */}
                    <button type="button" className="button-secondary">Configure</button>
                  </div>
                </div>
              </div>
              {/* Two more toggles stacked, with dividers */}
              <div className="mt-4 divide-y divide-border">
                <ToggleRow id="show-email" title="Expose email address" description="Let community members see your email address." />
                <ToggleRow id="show-activity" title="Publish recent activity" description="Display your posts and event activity." checked />
              </div>
            </section>

            {/* ===== STICKY ACTION BAR ===== */}
            {/* Floats 12px above the bottom of the screen while scrolling; blurred dark background; column on mobile, row on desktop */}
            <div className="sticky bottom-3 z-10 flex flex-col-reverse items-stretch justify-between gap-3 border border-border bg-[rgb(13_17_15/.9)] p-3 shadow-[0_16px_50px_rgb(0_0_0/.46)] backdrop-blur-xl sm:flex-row sm:items-center">
              {/* Red delete button; type="button" so it doesn't submit; no handler yet */}
              <button type="button" className="button-quiet justify-start text-danger hover:bg-danger-soft">Delete identity</button>
              {/* Right group of buttons */}
              <div className="flex gap-2">
                {/* Discard = just a link back to dashboard (changes are not saved) */}
                <a href="/dashboard" className="button-secondary flex-1 sm:flex-none">Discard</a>
                {/* Submit button: sends the whole form via POST to /profile */}
                <button type="submit" className="button-primary flex-1 sm:flex-none">Commit changes</button>
              </div>
            </div>

          </div>{/* end right column */}
        </form>
      </div>{/* end container */}
    </main>
  </AppShell>
); // end of return

}
