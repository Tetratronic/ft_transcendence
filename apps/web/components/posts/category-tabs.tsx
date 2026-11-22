"use client";

import { cn } from "@/lib/utils";

export type FeedCategory = string | null;

type Tab = { label: string; value: FeedCategory };

const TABS: Tab[] = [
  { label: "All", value: null },
  { label: "Team", value: "team" },
  { label: "CTF", value: "ctf" },
  { label: "News", value: "news" },
  { label: "General", value: "general" },
  { label: "Learning", value: "learning" },
];

type CategoryTabsProps = {
  value: FeedCategory;
  onChange: (value: FeedCategory) => void;
  className?: string;
};

export function CategoryTabs({ value, onChange, className }: CategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Feed categories"
      className={cn(
        "sticky top-16 z-20 flex h-[53px] shrink-0 border-b border-post-border bg-post-bg/95 md:bg-post-bg/85 md:backdrop-blur-sm",
        className,
      )}
    >
      {TABS.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "flex flex-1 items-center justify-center text-[15px] text-post-dim transition-colors hover:bg-post-hover",
              active && "font-bold text-post-text",
            )}
          >
            <span className="relative flex h-full items-center px-2">
              {tab.label}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 bottom-0 h-1 rounded-full bg-post-blue",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}