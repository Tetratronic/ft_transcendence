"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/post-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost, getPostsByAuthor, likePost, relativeTime, unlikePost, type Post } from "@/lib/posts-api";

type ProfilePostsProps = {
  authorId: string | null | undefined;
  canManage?: boolean;
};

type Status = "loading" | "ready" | "error";

export function ProfilePosts({ authorId, canManage = false }: ProfilePostsProps) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const canManagePosts = canManage || canModerateContent(user?.role);
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  useEffect(() => {
    if (!authorId) {
      setPosts([]);
      setStatus("ready");
      return;
    }

    const controller = new AbortController();
    setStatus("loading");
    setLikeError(null);

    getPostsByAuthor(authorId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPosts(data);
        setStatus("ready");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStatus("error");
      });

    return () => controller.abort();
  }, [authorId, attempt]);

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

  function openPost(id: string) {
    router.push(`/dashboard/posts/${id}`);
  }

  function handleShare(post: Post) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(
        `${window.location.origin}/dashboard/posts/${post.id}`,
      );
    }
  }

  async function handleDelete(post: Post) {
    const message = post.authorId === user?.id
      ? "Delete this post? This cannot be undone."
      : "You are deleting another member's post as a moderator. This cannot be undone.";
    if (!window.confirm(message)) return;

    setActionError(null);
    try {
      await deletePost(post.id);
      setPosts((current) => current.filter((item) => item.id !== post.id));
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete this post.",
      );
    }
  }

  function handleUpdated(updated: Post) {
    setPosts((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    setEditingPost(null);
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Posts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(likeError || actionError) && (
            <p className="text-sm text-red-500">{likeError ?? actionError}</p>
          )}

        {status === "loading" ? (
          <div className="space-y-3">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-44 animate-pulse rounded-3xl bg-post-card"
              />
            ))}
          </div>
        ) : status === "error" ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Could not load this user&apos;s posts.
            </p>
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="rounded-full bg-post-blue px-4 py-1.5 text-sm font-bold text-post-white"
            >
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No posts yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {posts.map((post) => {
              const profile = post.author.profile;
              const authorName =
                [profile?.name, profile?.lastName].filter(Boolean).join(" ") ||
                post.author.username;
              const avatarUrl = profile?.imageUrl
                ? `${API_URL}/avatar/${encodeURIComponent(profile.imageUrl)}`
                : undefined;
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
                  isOwner={canManage}
                  canManage={canManagePosts}
                  onEdit={() => setEditingPost(post)}
                  onDelete={() => void handleDelete(post)}
                  onLike={() => void handleLike(post)}
                  onComment={() => openPost(post.id)}
                  onOpen={() => openPost(post.id)}
                  onShare={() => handleShare(post)}
                />
              );
            })}
          </div>
        )}
        </CardContent>
      </Card>

      {editingPost && (
        <CreatePost
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onUpdated={handleUpdated}
        />
      )}
    </>
  );
}