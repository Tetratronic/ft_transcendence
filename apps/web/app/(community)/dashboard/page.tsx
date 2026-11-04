"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PenLine } from "lucide-react";
import { CategoryTabs, type FeedCategory } from "@/components/posts/category-tabs";
import { Button } from "@/components/ui/button";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/post-card";
import { API_URL } from "@/lib/api";
import { getFeed, getProfiles, likePost, relativeTime, unlikePost, type Post, type PublicProfile } from "@/lib/posts-api";

export default function DashboardPage() {
  const router = useRouter();
  const [category, setCategory] = useState<FeedCategory>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [profiles, setProfiles] = useState<Record<string, PublicProfile>>({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLikeError(null);
    setPosts([]);

    getFeed({ page: 1, category, signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setPosts(response.data);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load posts.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [category, attempt]);

  useEffect(() => {
    const controller = new AbortController();

    getProfiles(controller.signal)
      .then((data) => {
        if (controller.signal.aborted || !Array.isArray(data)) return;
        const byUser: Record<string, PublicProfile> = {};
        for (const profile of data) byUser[profile.id_user] = profile;
        setProfiles(byUser);
      })
      .catch(() => {
        // Profiles are optional here; the card falls back to initials.
      });

    return () => controller.abort();
  }, []);

  async function handleLike(post: Post) {
    const wasLiked = post.likedByMe;
    setLikeError(null);
    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? {
              ...item,
              likedByMe: !wasLiked,
              likeCount: item.likeCount + (wasLiked ? -1 : 1),
            }
          : item,
      ),
    );

    try {
      const result = wasLiked
        ? await unlikePost(post.id)
        : await likePost(post.id);

      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, likedByMe: result.liked, likeCount: result.likeCount }
            : item,
        ),
      );
    } catch (err: unknown) {
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, likedByMe: wasLiked, likeCount: post.likeCount }
            : item,
        ),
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

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-post-bg text-post-text">
      <CategoryTabs value={category} onChange={setCategory} />

      <div
        id="compose"
        className="flex scroll-mt-32 items-center justify-between border-b border-post-border px-4 py-3"
      >
        <h1 className="text-[15px] font-bold text-post-text">Latest posts</h1>
        <Button
          size="lg"
          onClick={() => setComposerOpen(true)}
          className="rounded-full bg-post-blue px-4 font-bold text-post-white hover:bg-post-blue/90"
        >
          <PenLine aria-hidden="true" />
          Create post
        </Button>
      </div>

      {likeError && (
        <p className="border-b border-post-border px-4 py-2 text-sm text-red-500">
          {likeError}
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
        <p className="p-10 text-center text-sm text-post-dim">No posts yet.</p>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          {posts.map((post) => {
            const profile = profiles[post.author.id];
            const authorName =
              [profile?.name, profile?.lastName]
                .filter(Boolean)
                .join(" ") || post.author.username;
            const avatarUrl = profile?.imageUrl
              ? `${API_URL}/avatar/${encodeURIComponent(profile.imageUrl)}`
              : undefined;

            return (
              <PostCard
                key={post.id}
                authorName={authorName}
                username={post.author.username}
                avatarUrl={avatarUrl}
                time={relativeTime(post.createdAt)}
                title={post.title}
                content={post.content}
                category={post.category.name}
                imageUrl={
                  post.imageUrl ? `${API_URL}${post.imageUrl}` : undefined
                }
                likeCount={post.likeCount}
                commentCount={post.commentCount}
                liked={post.likedByMe}
                onLike={() => void handleLike(post)}
                onComment={() =>
                  router.push(`/dashboard/posts/${post.id}`)
                }
                onOpen={() => router.push(`/dashboard/posts/${post.id}`)}
                onShare={() => handleShare(post)}
              />
            );
          })}
        </div>
      )}

      {composerOpen && (
        <CreatePost
          onClose={() => setComposerOpen(false)}
          onCreated={() => {
            setComposerOpen(false);
            setCategory(null);
            setAttempt((value) => value + 1);
          }}
        />
      )}
    </div>
  );
}
