"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Comments } from "@/components/ui/comments";
import { PostCard } from "@/components/ui/post-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { ApiError, getPost, getProfiles, likePost, relativeTime, unlikePost, type Post, type PublicProfile } from "@/lib/posts-api";

export default function PostDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user: currentUser } = useCurrentUser();

  const [post, setPost] = useState<Post | null>(null);
  const [profiles, setProfiles] = useState<Record<string, PublicProfile>>({});
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNotFound(false);
    setPost(null);

    getPost(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPost(data);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(
          err instanceof Error ? err.message : "Could not load this post.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id, attempt]);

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
        // Keep the initials fallback if profiles cannot be loaded.
      });

    return () => controller.abort();
  }, []);

  async function handleLike() {
    if (!post) return;

    const wasLiked = post.likedByMe;
    setLikeError(null);
    setPost({
      ...post,
      likedByMe: !wasLiked,
      likeCount: post.likeCount + (wasLiked ? -1 : 1),
    });

    try {
      const result = wasLiked
        ? await unlikePost(post.id)
        : await likePost(post.id);

      setPost((current) =>
        current
          ? { ...current, likedByMe: result.liked, likeCount: result.likeCount }
          : current,
      );
    } catch (err: unknown) {
      setPost((current) =>
        current
          ? { ...current, likedByMe: wasLiked, likeCount: post.likeCount }
          : current,
      );
      setLikeError(
        err instanceof Error ? err.message : "Could not update like.",
      );
    }
  }

  function handleShare() {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
    }
  }

  const profile = post ? profiles[post.author.id] : undefined;
  const authorName = post
    ? [profile?.name, profile?.lastName].filter(Boolean).join(" ") ||
      post.author.username
    : "";
  const avatarUrl = profile?.imageUrl
    ? `${API_URL}/avatar/${encodeURIComponent(profile.imageUrl)}`
    : undefined;

  const currentUserProfile = currentUser ? profiles[currentUser.id] : undefined;
  const commentUser = currentUser
    ? {
        id: currentUser.id,
        username: currentUser.username,
        avatarUrl: currentUserProfile?.imageUrl
          ? `${API_URL}/avatar/${encodeURIComponent(currentUserProfile.imageUrl)}`
          : undefined,
      }
    : null;

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-post-bg text-post-text">
      <div className="sticky top-16 z-20 flex h-[53px] items-center gap-4 border-b border-post-border bg-post-bg/85 px-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="grid size-9 place-items-center rounded-full text-post-text transition-colors hover:bg-post-hover"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <h1 className="text-xl font-bold text-post-text">Post</h1>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl bg-post-card" />
        ) : notFound ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm text-post-dim">This post doesn&apos;t exist.</p>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-full bg-post-blue px-4 py-1.5 text-sm font-bold text-post-white"
            >
              Back to feed
            </button>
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
        ) : post ? (
          <div className="flex flex-col gap-3">
            {likeError && <p className="text-sm text-red-500">{likeError}</p>}
            <PostCard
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
              clampContent={false}
              onLike={() => void handleLike()}
              onComment={() =>
                document
                  .getElementById("comments")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              onShare={handleShare}
            />

            <Comments
              postId={post.id}
              currentUser={commentUser}
              onCountChange={(count) =>
                setPost((current) =>
                  current ? { ...current, commentCount: count } : current,
                )
              }
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
