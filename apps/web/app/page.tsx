import Link from "next/link";
import { BrandMark } from "@/components/app-shell";

const ctfs = [
  { date: "18 OCT", title: "Hack The Boo", format: "Jeopardy", status: "Registration open" },
  { date: "02 NOV", title: "BlueHens CTF", format: "Hybrid", status: "Team forming" },
  { date: "16 NOV", title: "CyberSpace CTF", format: "Jeopardy", status: "Upcoming" },
];

export default function Home() {
  return (
    <main className="site-grid min-h-[100dvh] overflow-hidden">
      <header className="relative mx-auto flex h-[72px] w-[min(100%-2rem,1280px)] items-center justify-between border-b border-border/80">
        <BrandMark />
        <nav className="hidden items-center gap-7 text-sm text-fg-secondary md:flex" aria-label="Marketing navigation">
          <a href="#community" className="transition hover:text-fg">Community</a>
          <a href="#ctfs" className="transition hover:text-fg">CTFs</a>
          <a href="#open-project" className="transition hover:text-fg">Open project</a>
        </nav>
        <Link href="/login" className="button-secondary">Sign in</Link>
      </header>

      <section className="relative mx-auto grid min-h-[calc(100dvh-72px)] w-[min(100%-2rem,1280px)] items-center gap-10 py-12 md:grid-cols-[1.05fr_.95fr] md:py-16">
        <div className="page-enter max-w-2xl">
          <p className="mono-label mb-5">Open cybersecurity network</p>
          <h1 className="max-w-[21ch] text-5xl font-semibold leading-[1.02] tracking-[-.052em] sm:text-6xl">
            Find your people. Break better systems.
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-8 text-fg-secondary">
            Share research, build a team, and track the CTFs worth showing up for.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="button-primary">Join the network</Link>
            <a href="#ctfs" className="button-secondary">Explore CTFs</a>
          </div>
        </div>

        <div className="tech-frame relative hidden h-[min(66dvh,650px)] overflow-hidden border border-border md:block">
          <div
            className="absolute inset-0 bg-cover bg-center saturate-[.7] contrast-[1.08]"
            style={{ backgroundImage: "linear-gradient(180deg, rgba(214,91,96,.08), transparent 42%, rgba(9,9,11,.97) 100%), url('https://images.unsplash.com/photo-1760199789455-49098afd02f0?auto=format&fit=crop&w=1600&q=88')" }}
            role="img"
            aria-label="Security researcher working across multiple monitors in a dark workspace"
          />
          <a href="https://unsplash.com/photos/hLAmfdxGlls" target="_blank" rel="noreferrer" className="absolute right-4 top-4 z-10 font-mono text-[9px] uppercase tracking-wider text-white/45 transition-colors hover:text-white/80">Photo · Julio Lopez</a>
          <div className="absolute inset-x-0 bottom-0 z-10 p-7">
            <p className="font-mono text-xs uppercase tracking-[.08em] text-accent">Built in the open</p>
            <p className="mt-2 max-w-sm text-xl font-medium leading-7">A home for write-ups, questions, tools, and the teams behind them.</p>
          </div>
        </div>
      </section>

      <section id="community" className="relative border-y border-border bg-surface/60">
        <div className="mx-auto grid w-[min(100%-2rem,1280px)] gap-12 py-20 md:grid-cols-[.75fr_1.25fr] md:py-28">
          <div>
            <h2 className="max-w-[10ch] text-4xl font-semibold tracking-[-.045em] sm:text-5xl">Security work is social.</h2>
            <p className="mt-5 max-w-[42ch] text-fg-secondary">Publish what you learned. Ask precise questions. Find collaborators before the next event starts.</p>
          </div>
          <div className="grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2">
            <article className="bg-surface p-6 sm:row-span-2 sm:p-8">
              <span className="mono-label">Write-ups</span>
              <h3 className="mt-16 text-2xl font-semibold tracking-tight sm:mt-28">Keep the useful details.</h3>
              <p className="mt-3 text-sm text-fg-secondary">Post techniques, failed paths, and clean solutions where other practitioners can discuss them.</p>
            </article>
            <article className="signal-panel p-6 sm:p-8">
              <span className="mono-label text-accent">Teams</span>
              <h3 className="mt-10 text-xl font-semibold">Build around real skills.</h3>
              <p className="mt-2 text-sm text-fg-secondary">Find teammates by discipline, availability, and event.</p>
            </article>
            <article className="bg-surface-raised p-6 sm:p-8">
              <span className="mono-label">Discussion</span>
              <h3 className="mt-10 text-xl font-semibold">Questions with context.</h3>
              <p className="mt-2 text-sm text-fg-secondary">Follow threads from first clue to working exploit.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="ctfs" className="relative mx-auto w-[min(100%-2rem,1280px)] py-20 md:py-28">
        <h2 className="text-4xl font-semibold tracking-[-.045em] sm:text-5xl">CTFs on the horizon</h2>
        <p className="mt-4 max-w-[52ch] text-fg-secondary">A focused view of current and upcoming competitions. Follow an event, then find a team.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-[1.35fr_.65fr]">
          <article className="surface p-6 md:row-span-2 md:p-8">
            <div className="flex items-start justify-between gap-6">
              <p className="font-mono text-sm text-accent">{ctfs[0].date}</p>
              <span className="text-xs text-fg-muted">{ctfs[0].status}</span>
            </div>
            <h3 className="mt-20 text-3xl font-semibold tracking-tight md:mt-32">{ctfs[0].title}</h3>
            <p className="mt-2 text-sm text-fg-secondary">{ctfs[0].format} format. Open to teams and solo players.</p>
          </article>
          {ctfs.slice(1).map((ctf) => (
            <article key={ctf.title} className="surface flex min-h-40 flex-col justify-between p-6">
              <div className="flex justify-between gap-4 font-mono text-xs"><span className="text-accent">{ctf.date}</span><span className="text-fg-muted">{ctf.status}</span></div>
              <div><h3 className="text-xl font-semibold">{ctf.title}</h3><p className="mt-1 text-sm text-fg-secondary">{ctf.format}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section id="open-project" className="relative border-t border-border bg-surface">
        <div className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col items-start gap-8 py-20 md:flex-row md:items-end md:justify-between md:py-24">
          <div><h2 className="max-w-[14ch] text-4xl font-semibold tracking-[-.045em] sm:text-5xl">The project belongs to its community.</h2><p className="mt-5 max-w-[54ch] text-fg-secondary">Transcendence is open. Help shape a useful, durable place for cybersecurity people to learn and collaborate.</p></div>
          <Link href="/register" className="button-primary">Create an account</Link>
        </div>
      </section>

      <footer className="relative mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-8 text-sm text-fg-muted sm:flex-row sm:items-center sm:justify-between">
        <BrandMark />
        <p>Open source. Built for the security community.</p>
      </footer>
    </main>
  );
}
