"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, LoaderCircle, Search } from "lucide-react";
import { PostCard } from "@/components/ui/post-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import {
  deletePost,
  getCategories,
  likePost,
  relativeTime,
  unlikePost,
  type Category,
  type Post,
} from "@/lib/posts-api";
import {
  searchPosts,
  type SearchResponse,
  type SearchSort,
  type SearchSource,
} from "@/lib/search-api";

const SORTS: { label: string; value: SearchSort }[] = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Most liked", value: "liked" },
  { label: "Most commented", value: "commented" },
];

const SOURCES: { label: string; value: SearchSource }[] = [
  { label: "All posts", value: "all" },
  { label: "From people", value: "user" },
  { label: "From teams", value: "team" },
];

export default function SearchPage() {
  const router = useRouter();
  const { user: currentUser } = useCurrentUser();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState<SearchSource>("all");
  const [sort, setSort] = useState<SearchSort>("newest");
  const [hasImage, setHasImage] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getCategories(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCategories(data);
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLikeError(null);

    searchPosts({
      q: debouncedQuery,
      page,
      category,
      source,
      sort,
      hasImage,
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) setResult(response);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult(null);
        setError(err instanceof Error ? err.message : "Could not search posts.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, category, source, sort, hasImage, page, attempt]);

  async function handleLike(post: Post) {
    const wasLiked = post.likedByMe;
    setLikeError(null);
    setResult((current) =>
      current
        ? {
            ...current,
            data: current.data.map((item) =>
              item.id === post.id
                ? {
                    ...item,
                    likedByMe: !wasLiked,
                    likeCount: item.likeCount + (wasLiked ? -1 : 1),
                  }
                : item,
            ),
          }
        : current,
    );

    try {
      const response = wasLiked
        ? await unlikePost(post.id)
        : await likePost(post.id);

      setResult((current) =>
        current
          ? {
              ...current,
              data: current.data.map((item) =>
                item.id === post.id
                  ? {
                      ...item,
                      likedByMe: response.liked,
                      likeCount: response.likeCount,
                    }
                  : item,
              ),
            }
          : current,
      );
    } catch (err: unknown) {
      setResult((current) =>
        current
          ? {
              ...current,
              data: current.data.map((item) =>
                item.id === post.id
                  ? { ...item, likedByMe: wasLiked, likeCount: post.likeCount }
                  : item,
              ),
            }
          : current,
      );
      setLikeError(
        err instanceof Error ? err.message : "Could not update like.",
      );
    }
  }

  function handleShare(post: Post) {
    const url = `${window.location.origin}/dashboard/posts/${post.id}`;
    if (navigator.clipboard) void navigator.clipboard.writeText(url);
  }

  async function handleDelete(post: Post) {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;

    setActionError(null);
    try {
      await deletePost(post.id);
      setResult((current) =>
        current
          ? {
              ...current,
              data: current.data.filter((item) => item.id !== post.id),
              total: Math.max(0, current.total - 1),
            }
          : current,
      );
      if (result && result.data.length === 1 && page > 1) setPage(page - 1);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete this post.",
      );
    }
  }

  const posts = result?.data ?? [];

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-post-bg text-post-text">
      <div className="sticky top-16 z-20 border-b border-post-border bg-post-bg/85 px-4 py-3 backdrop-blur-md">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-post-dim"
            aria-hidden="true"
          />
          <input
            type="search"
            role="searchbox"
            aria-label="Search posts"
            placeholder="Search posts, people or teams"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 w-full rounded-full border border-post-border bg-post-card pl-9 pr-10 text-[15px] text-post-text outline-none placeholder:text-post-dim focus:border-post-blue"
          />
          {loading && (
            <LoaderCircle
              className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-post-dim"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            aria-label="Category"
            className="h-9 rounded-full border border-post-border bg-post-card px-3 text-sm font-semibold text-post-text outline-none focus:border-post-blue"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={source}
            onChange={(event) => {
              setSource(event.target.value as SearchSource);
              setPage(1);
            }}
            aria-label="Source"
            className="h-9 rounded-full border border-post-border bg-post-card px-3 text-sm font-semibold text-post-text outline-none focus:border-post-blue"
          >
            {SOURCES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SearchSort);
              setPage(1);
            }}
            aria-label="Sort by"
            className="h-9 rounded-full border border-post-border bg-post-card px-3 text-sm font-semibold text-post-text outline-none focus:border-post-blue"
          >
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <label className="inline-flex h-9 items-center gap-2 rounded-full border border-post-border bg-post-card px-3 text-sm font-semibold text-post-text">
            <input
              type="checkbox"
              checked={hasImage}
              onChange={(event) => {
                setHasImage(event.target.checked);
                setPage(1);
              }}
              className="size-4 accent-post-blue"
            />
            With image
          </label>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-post-border px-4 py-3">
        <h1 className="text-[15px] font-bold text-post-text">Search results</h1>
        {result && !loading && (
          <p className="text-sm text-post-dim">
            {result.total} {result.total === 1 ? "post" : "posts"}
          </p>
        )}
      </div>

      {(likeError || actionError) && (
        <p className="border-b border-post-border px-4 py-2 text-sm text-red-500">
          {likeError ?? actionError}
        </p>
      )}

      {loading ? (
        <div className="flex flex-col gap-3 p-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-44 animate-pulse rounded-3xl bg-post-card"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-sm text-post-dim">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="rounded-full bg-post-blue px-4 py-1.5 text-sm font-bold text-post-white"
          >
            Retry
          </button>
        </div>
      ) : posts.length === 0 ? (
        <p className="p-10 text-center text-sm text-post-dim">
          {debouncedQuery
            ? `No posts found for "${debouncedQuery}".`
            : "No posts match these filters."}
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 p-4">
            {posts.map((post) => {
              const profile = post.author.profile;
              const authorName =
                [profile?.name, profile?.lastName].filter(Boolean).join(" ") ||
                post.author.username;
              const avatarUrl = profile?.imageUrl
                ? `${API_URL}/avatar/${encodeURIComponent(profile.imageUrl)}`
                : undefined;
              const profileId = profile?.id;
              const team = post.team;

              return (
                <PostCard
                  key={post.id}
                  authorName={authorName}
                  username={post.author.username}
                  avatarUrl={avatarUrl}
                  time={relativeTime(post.createdAt)}
                  content={post.content}
                  category={post.category.name}
                  team={
                    team
                      ? {
                          name: team.name,
                          slug: team.slug,
                          imageUrl: team.imageUrl,
                        }
                      : null
                  }
                  onOpenTeam={
                    team
                      ? () =>
                          router.push(`/team/${encodeURIComponent(team.slug)}`)
                      : undefined
                  }
                  imageUrl={
                    post.imageUrl ? `${API_URL}${post.imageUrl}` : undefined
                  }
                  likeCount={post.likeCount}
                  commentCount={post.commentCount}
                  liked={post.likedByMe}
                  onLike={() => void handleLike(post)}
                  onComment={() => router.push(`/dashboard/posts/${post.id}`)}
                  onOpen={() => router.push(`/dashboard/posts/${post.id}`)}
                  onViewProfile={
                    profileId
                      ? () => router.push(`/profile/${profileId}`)
                      : undefined
                  }
                  onShare={() => handleShare(post)}
                  isOwner={currentUser?.id === post.authorId}
                  onDelete={() => void handleDelete(post)}
                />
              );
            })}
          </div>

          {result && result.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 border-t border-post-border px-4 py-4">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-full border border-post-border px-3 py-1.5 text-sm font-bold text-post-text transition-colors hover:bg-post-hover disabled:opacity-40"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm text-post-dim">
                Page {result.page} of {result.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => value + 1)}
                disabled={!result.hasMore}
                className="inline-flex items-center gap-1 rounded-full border border-post-border px-3 py-1.5 text-sm font-bold text-post-text transition-colors hover:bg-post-hover disabled:opacity-40"
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
