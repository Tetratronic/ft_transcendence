"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Comments } from "@/components/ui/comments";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/post-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { canModerateContent } from "@/lib/moderation-permissions";
import { ApiError, deletePost, getPost, likePost, relativeTime, unlikePost, type Post } from "@/lib/posts-api";

export default function PostDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user: currentUser } = useCurrentUser();
  const canManagePosts = canModerateContent(currentUser?.role);

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);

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

  async function handleShare() {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleDeletePost() {
    if (!post) return;
    const message = post.authorId === currentUser?.id
      ? "Delete this post? This cannot be undone."
      : "You are deleting another member's post as a moderator. This cannot be undone.";
    if (!window.confirm(message)) return;

    setActionError(null);
    try {
      await deletePost(post.id);
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete this post.",
      );
    }
  }

  const authorProfile = post?.author.profile;
  const authorName = post
    ? [authorProfile?.name, authorProfile?.lastName].filter(Boolean).join(" ") ||
      post.author.username
    : "";
  const avatarUrl = authorProfile?.imageUrl
    ? `${API_URL}/avatar/${encodeURIComponent(authorProfile.imageUrl)}`
    : undefined;
  const authorProfileId = authorProfile?.id;
  const team = post?.team;
  const isOwner = Boolean(post && currentUser && post.authorId === currentUser.id);
  const commentUser = currentUser
    ? {
        id: currentUser.id,
        username: currentUser.username,
        avatarUrl: currentUser.profile?.imageUrl
          ? `${API_URL}/avatar/${encodeURIComponent(currentUser.profile.imageUrl)}`
          : undefined,
      }
    : null;

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-post-bg text-post-text">
      <div className="sticky top-16 z-20 flex h-[53px] items-center gap-4 border-b border-post-border bg-post-bg/95 md:bg-post-bg/85 px-4 md:backdrop-blur-sm">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="grid size-9 place-items-center rounded-full text-post-text transition-colors hover:bg-post-hover"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <h1 className="text-xl font-bold text-post-text">Post</h1>
        <div className="flex-1" />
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
            {actionError && (
              <p className="text-sm text-red-500">{actionError}</p>
            )}
            <PostCard
              authorName={authorName}
              username={post.author.username}
              avatarUrl={avatarUrl}
              time={relativeTime(post.createdAt)}
              content={post.content}
              category={post.category.name}
              team={team ? { name: team.name, slug: team.slug, imageUrl: team.imageUrl } : null}
              onOpenTeam={
                team
                  ? () => router.push(`/team/${encodeURIComponent(team.slug)}`)
                  : undefined
              }
              imageUrl={
                post.imageUrl ? `${API_URL}${post.imageUrl}` : undefined
              }
              likeCount={post.likeCount}
              commentCount={post.commentCount}
              liked={post.likedByMe}
              clampContent={false}
              isOwner={isOwner}
              canManage={canManagePosts}
              onEdit={() => setEditing(true)}
              onDelete={() => void handleDeletePost()}
              onLike={() => void handleLike()}
              onComment={() =>
                document
                  .getElementById("comments")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              onShare={handleShare}
              onViewProfile={
                authorProfileId
                  ? () => router.push(`/profile/${authorProfileId}`)
                  : undefined
              }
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

      {editing && post && (
        <CreatePost
          post={post}
          onClose={() => setEditing(false)}
          onUpdated={(updated) => {
            setPost(updated);
            setEditing(false);
          }}
        />
      )}

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 top-[8.5rem] z-50 -translate-x-1/2 rounded-full bg-post-blue px-4 py-2 text-sm font-bold text-post-white shadow-lg transition-all duration-300 ${
          copied ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
        }`}
      >
        Link copied!
      </div>
    </div>
  );
}
