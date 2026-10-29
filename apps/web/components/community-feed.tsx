"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Heart, MessageCircle, Radio, RefreshCw } from "lucide-react";
import { API_URL } from "@/lib/api";
import { useApiResource } from "@/hooks/use-api-resource";
import { PostComposer } from "@/components/post-composer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type Post = {
  id: string;
  title: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  author: { username: string };
  category: { name: string; slug: string };
  likeCount: number;
  commentCount: number;
};
type FeedResponse = { data: Post[]; hasMore: boolean; totalPages: number };

function FeedPost({ post }: { post: Post }) {
  const [expanded, setExpanded] = useState(false);
  const long = post.content.length > 350 || post.content.split("\n").length > 5;

  return (
    <article className="min-w-0 px-4 py-6 transition-colors hover:bg-muted/15 sm:px-6">
      <div className="flex items-start gap-3">
        <Avatar size="lg"><AvatarFallback>{post.author.username.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="max-w-full truncate text-sm font-semibold">@{post.author.username}</p>
            <span aria-hidden="true" className="text-muted-foreground">·</span>
            <time dateTime={post.createdAt} className="text-xs text-muted-foreground">{new Date(post.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</time>
            <Badge variant="outline" className="ml-auto">{post.category.name}</Badge>
          </header>
          <h3 className="mt-3 text-base font-semibold leading-6 break-words">{post.title}</h3>
          <p className={cn("mt-2 text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-foreground/85", long && !expanded && "line-clamp-5")}>{post.content}</p>
          {long && <Button variant="link" size="sm" className="mt-1 px-0" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>{expanded ? "Show less" : "Read more"}</Button>}
          {post.imageUrl && /^\/uploads\/[\w.-]+$/.test(post.imageUrl) && (
            // Uploaded images are served by the configured API host.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${API_URL}${post.imageUrl}`} alt={`Image attached to ${post.title}`} loading="lazy" className="mt-4 max-h-96 w-full rounded-xl border border-border object-contain" />
          )}
          <footer className="mt-4 flex items-center gap-7 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2" aria-label={`${post.commentCount ?? 0} comments`}><MessageCircle aria-hidden="true" className="size-4" />{post.commentCount ?? 0}</span>
            <span className="inline-flex items-center gap-2" aria-label={`${post.likeCount ?? 0} likes`}><Heart aria-hidden="true" className="size-4" />{post.likeCount ?? 0}</span>
            <span className="ml-auto font-mono text-[10px]">#{post.category.slug}</span>
          </footer>
        </div>
      </div>
    </article>
  );
}

function FeedSkeleton() {
  return <div role="status" className="flex flex-col gap-8 p-6"><span className="sr-only">Loading posts…</span>{[0, 1, 2].map((index) => <div key={index} className="flex gap-3" aria-hidden="true"><Skeleton className="size-10 shrink-0 rounded-full" /><div className="flex flex-1 flex-col gap-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-20 w-full" /></div></div>)}</div>;
}

export function CommunityFeed({ user }: { user: { id: string; username: string } }) {
  const [tab, setTab] = useState("latest");
  const [page, setPage] = useState(1);
  const feed = useApiResource<FeedResponse | Post[]>(tab === "mine" ? `/posts/author/${encodeURIComponent(user.id)}` : `/feed?page=${page}&limit=10`);
  const posts = Array.isArray(feed.data) ? feed.data : feed.data?.data;
  const pagination = feed.data && !Array.isArray(feed.data) ? feed.data : null;

  return (
    <>
      <div className="flex flex-col gap-2 px-4 pt-7 pb-5 sm:px-6">
        <p className="font-mono text-xs text-muted-foreground">THE COMMUNITY FEED</p>
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">Welcome back, {user.username}.</h1>
        <p className="text-sm leading-6 text-muted-foreground">Fresh perspectives. Shared discoveries. Your people.</p>
      </div>
      <PostComposer username={user.username} onPublished={() => { setPage(1); setTab("latest"); feed.reload(); }} />
      <Separator />
      <Tabs value={tab} onValueChange={(value) => { setTab(String(value)); setPage(1); }} className="gap-0">
        <div className="flex items-center gap-2 px-4 py-3 sm:px-6">
          <TabsList variant="line" className="h-10 flex-1">
            <TabsTrigger value="latest">Latest</TabsTrigger>
            <TabsTrigger value="mine">My posts</TabsTrigger>
          </TabsList>
          <Button variant="ghost" size="icon" aria-label="Refresh feed" disabled={feed.loading} onClick={feed.reload}><RefreshCw /></Button>
        </div>
        <Separator />
        {["latest", "mine"].map((value) => (
          <TabsContent key={value} value={value}>
            <h2 className="sr-only">{value === "latest" ? "Latest community posts" : "Your posts"}</h2>
            {feed.loading ? <FeedSkeleton /> : feed.error ? (
              <div className="flex flex-col items-start gap-4 p-6"><Alert><AlertDescription>{feed.error}</AlertDescription></Alert><Button variant="outline" onClick={feed.reload}>Try again</Button></div>
            ) : posts?.length ? (
              <div>{posts.map((post) => <div key={post.id}><FeedPost post={post} /><Separator /></div>)}</div>
            ) : (
              <Empty className="py-16"><EmptyHeader><EmptyMedia variant="icon"><Radio /></EmptyMedia><EmptyTitle>{value === "mine" ? "Your next discovery belongs here" : "Start the conversation"}</EmptyTitle><EmptyDescription>Share a finding or ask a question. Someone else might be working on the same thing.</EmptyDescription></EmptyHeader></Empty>
            )}
            {!feed.loading && !feed.error && pagination && (page > 1 || pagination.hasMore) && (
              <nav aria-label="Feed pages" className="flex items-center justify-between gap-2 p-4">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft data-icon="inline-start" />Previous</Button>
                <span className="text-xs text-muted-foreground">Page {page} of {Math.max(1, pagination.totalPages)}</span>
                <Button variant="outline" size="sm" disabled={!pagination.hasMore} onClick={() => setPage((value) => value + 1)}>Next<ArrowRight data-icon="inline-end" /></Button>
              </nav>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
