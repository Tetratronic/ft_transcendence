import Link from "next/link";
import { Terminal } from "lucide-react";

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
        <span className="flex flex-col">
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

