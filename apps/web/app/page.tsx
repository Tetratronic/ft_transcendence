import Link from "next/link";
import {
  ArrowRight,
  FileCode2,
  MessageSquare,
  ShieldCheck,
  Terminal,
  Users,
  type LucideIcon,
} from "lucide-react";

import Image from "next/image";

import { LegalLinks } from "@/components/legal-links";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {BorderBeam} from "@/components/ui/border-beam";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const BRAND = "Ring Zero";

const ROUTES = {
  login: "/login",
  register: "/register",
};

const CATEGORIES = ["web", "pwn", "crypto", "rev", "forensics", "osint"];

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
};

const FEATURES: Feature[] = [
  {
    icon: FileCode2,
    title: "Writeups & posts",
    description:
      "Share solves, payloads and notes in posts built for code, not just captions.",
    className: "md:col-span-2",
  },
  {
    icon: Users,
    title: "Teams",
    description: "Build a squad, set roles and recruit for the next CTF.",
  },
  {
    icon: MessageSquare,
    title: "Real-time chat",
    description: "Direct messages with live updates, read receipts and persistent history.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    description:
      "Email verification, GitHub OAuth, rotating httpOnly sessions and role-based access control.",
    className: "md:col-span-2",
  },
];

const STEPS = [
  {
    title: "Claim your handle",
    description: "Sign up with email or GitHub, verify your account and set up your profile.",
  },
  {
    title: "Find your people",
    description: "Connect with friends, join a team or start your own.",
  },
  {
    title: "Share the hunt",
    description: "Post progress, publish writeups and learn from every solve.",
  },
];

export default function LandingPage() {
  return (
    <div className="dark relative isolate min-h-screen bg-background font-sans text-foreground">
      {/* Keep the decoration behind the content and out of hit testing.
          Sized to the large viewport (lvh) so it does not resize/re-rasterize
          when the mobile browser toolbar shows or hides. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh transform-gpu">
        <Image
          src="/images/photo-1649061658110-b239d2cd1a51.avif"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/5 via-background/30 to-background/95" />
      </div>
      <SiteHeader />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/40 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-mono text-sm font-semibold"
        >
          <Terminal className="size-4 text-primary" />
          {BRAND}
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#features" className="transition-colors hover:text-foreground">
            Features
          </a>
          <a
            href="#how-it-works"
            className="transition-colors hover:text-foreground"
          >
            How it works
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.login}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Log in
          </Link>
          <Link href={ROUTES.register} className={buttonVariants({ size: "sm" })}>
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:py-28">
      <div className="space-y-8 rounded-2xl border border-border/40 bg-background/85 p-6 shadow-2xl sm:p-8 md:bg-background/70 md:backdrop-blur-xl">
        <Badge
          variant="outline"
          className="gap-2 border-primary/40 bg-background/40 font-mono text-xs"
        >
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
          the social layer for security people
        </Badge>

        <div className="space-y-4">
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Where hackers <span className="text-primary">share the hunt</span>.
          </h1>
          <p className="max-w-lg text-pretty text-lg text-muted-foreground">
            Post writeups, form CTF teams and talk shop in real time. A social
            platform built around the craft of security.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">

          <Link
            href={ROUTES.register}
            className={cn(
              buttonVariants({ size: "lg", variant: "secondary" }),
              "relative bg-card/80 md:bg-card/55 md:backdrop-blur-xl",
            )}
          >
            Create your account <ArrowRight className="size-4" />
            <BorderBeam
              duration={6}
              size={50}
              borderWidth={3}
              className="from-transparent via-primary to-transparent"
            />
          </Link>
          <Link
            href={ROUTES.login}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "relative bg-background/30 md:bg-background/5 md:backdrop-blur-xl",
            )}
          >
            Log in
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <Badge
              key={category}
              variant="secondary"
              className="font-mono font-normal"
            >
              #{category}
            </Badge>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-2xl space-y-3 rounded-2xl border border-border/40 bg-background/85 p-5 shadow-xl sm:p-6 md:bg-background/70 md:backdrop-blur-xl">
      <p className="font-mono text-sm text-primary">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

function Features() {
  return (
    <section
      id="features"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6"
    >
      <SectionHeading
        eyebrow="// features"
        title="Everything a security crew needs"
        description="Built around how security people actually work: solving, sharing and teaming up."
      />

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, description, className }) => (
          <Card
            key={title}
            className={cn(
              "group border-border/60 bg-card/85 transition-colors hover:border-primary/50 md:bg-card/60 md:backdrop-blur-md",
              className,
            )}
          >
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-md border border-border/60 bg-background/60 text-primary transition-colors group-hover:border-primary/50">
                <Icon className="size-5" />
              </div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6"
    >
      <SectionHeading
        eyebrow="// how it works"
        title="From signup to first solve"
        description="Three steps, no gatekeeping."
      />

      <ol className="mt-10 grid gap-8 rounded-2xl border border-border/40 bg-background/85 p-6 shadow-xl sm:p-8 md:grid-cols-3 md:bg-background/70 md:backdrop-blur-xl">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="relative space-y-3 border-l border-border/60 pl-6 md:border-l-0 md:border-t md:pl-0 md:pt-6"
          >
            <span className="absolute -left-[5px] top-0 size-2.5 rounded-full bg-primary md:-top-[5px] md:left-0" />
            <p className="font-mono text-sm text-primary">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="text-sm text-muted-foreground">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <Card className="border-primary/30 bg-card/75 md:bg-card/10 md:backdrop-blur-3xl">
        <CardContent className="flex flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="space-y-2">
            <p className="font-mono text-sm text-muted-foreground">
              <span className="text-primary">$</span> ./join --handle you
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to drop in?
            </h2>
            <p className="text-muted-foreground">
              Your next teammate is probably already here.
            </p>
          </div>
          <Link href={ROUTES.register} className={buttonVariants({ size: "lg" })}>
            Get started <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border/10 bg-background/85 md:bg-background/60 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <p className="font-mono">
          © {new Date().getFullYear()} {BRAND}
        </p>
        <LegalLinks />
      </div>
    </footer>
  );
}
