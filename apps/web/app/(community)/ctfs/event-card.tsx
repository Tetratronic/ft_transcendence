"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronUp, Globe, MapPin, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CtfEvent } from "./types";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
});

function duration(hours: number) {
  if (hours <= 0) return "—";
  if (hours < 48) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days}d ${hours % 24}h` : `${days}d`;
}

function countdown(target: string, now: number) {
  const minutes = Math.ceil((new Date(target).getTime() - now) / 60_000);
  if (minutes <= 0) return "now";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days) return `${days}d ${hours}h`;
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function EventCard({ event, now }: { event: CtfEvent; now: number | null }) {
  const [expanded, setExpanded] = useState(false);
  const live = event.status === "live";
  const initials = event.title.match(/[\p{L}\p{N}]+/gu)?.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "CTF";
  const remaining = now === null ? null : countdown(live ? event.finish : event.start, now);
  const detailsId = `ctf-${event.id}-details`;

  return (
    <Card   className=" bg-card/45  backdrop-blur-xl" role="article" aria-labelledby={`ctf-${event.id}-title`}>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={live ? "default" : "secondary"}>
            {live && <Radio aria-hidden="true" data-icon="inline-start" />}
            {live ? "Live now" : "Upcoming"}
          </Badge>
          {remaining !== null && <span className="text-xs text-muted-foreground">{live ? "Ends" : "Starts"} {remaining === "now" ? "now" : `in ${remaining}`}</span>}
        </div>
        <div className="flex items-start gap-3">
          <Avatar size="lg" aria-hidden="true">
            {event.logo && <AvatarImage src={event.logo} alt="" loading="lazy" referrerPolicy="no-referrer" />}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <CardTitle><h2 id={`ctf-${event.id}-title`} className="wrap-anywhere">{event.title}</h2></CardTitle>
            <CardDescription className="wrap-anywhere">{event.organizers.length ? `By ${event.organizers.join(", ")}` : "Organizer not listed"}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{event.format}</Badge>
          <Badge variant="outline">
            {event.onsite ? <MapPin aria-hidden="true" /> : <Globe aria-hidden="true" />}
            {event.onsite ? "On-site" : "Online"}
          </Badge>
          {event.restrictions && <Badge variant="secondary">{event.restrictions}</Badge>}
          {event.weight > 0 && <Badge variant="secondary">Weight {event.weight.toFixed(2)}</Badge>}
        </div>
        {event.onsite && event.location && <p className="text-sm text-muted-foreground wrap-anywhere">{event.location}</p>}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">Starts</dt><dd><time dateTime={event.start}>{dateFormat.format(new Date(event.start))}</time></dd></div>
          <div className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">Ends</dt><dd><time dateTime={event.finish}>{dateFormat.format(new Date(event.finish))}</time></dd></div>
          <div className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">Duration</dt><dd>{duration(event.durationHours)}</dd></div>
          <div className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">Teams registered</dt><dd>{event.participants.toLocaleString()}</dd></div>
        </dl>
        {event.description && <p id={detailsId} className={cn("whitespace-pre-line text-sm leading-relaxed text-muted-foreground wrap-anywhere", !expanded && "line-clamp-2")}>{event.description}</p>}
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        {event.description && (
          <Button variant="ghost" size="sm" aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Less" : "Details"}
            {expanded ? <ChevronUp data-icon="inline-end" /> : <ChevronDown data-icon="inline-end" />}
          </Button>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<a href={event.ctftimeUrl} target="_blank" rel="noopener noreferrer" />} nativeButton={false} role="link">
            CTFtime<ArrowUpRight data-icon="inline-end" />
          </Button>
          {event.url && (
            <Button size="sm" render={<a href={event.url} target="_blank" rel="noopener noreferrer" />} nativeButton={false} role="link">
              Event site<ArrowUpRight data-icon="inline-end" />
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

export function EventSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardHeader className="gap-4">
        <Skeleton className="h-5 w-20 rounded-full" />
        <div className="flex gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-20 w-full" /></CardContent>
      <CardFooter className="justify-end gap-2"><Skeleton className="h-7 w-20" /><Skeleton className="h-7 w-24" /></CardFooter>
    </Card>
  );
}
