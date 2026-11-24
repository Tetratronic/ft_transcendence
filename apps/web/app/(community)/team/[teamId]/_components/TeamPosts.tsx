"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MessageSquare } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/teamPostCard";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost, getPost, getTeamPosts, relativeTime, type Post } from "@/lib/posts-api";
import type { ViewerRole } from "../settings/_lib/types";

const PAGE_SIZE = 10;

type Props = {
  teamId: string;
  viewerRole: ViewerRole; // "admin" (owner/admin) | "member" | "visitor"
};

function resolveAvatarUrl(imageUrl: string | null | undefined) {
  if (!imageUrl) return undefined;
  return /^(https?:\/\/|\/)/.test(imageUrl)
    ? imageUrl
    : `${API_URL}/avatar/${encodeURIComponent(imageUrl)}`;
}

export default function TeamPosts({ teamId, viewerRole }: Props) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ postId: string; authorId: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadingMoreRef = useRef(false);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Team admins/owner and content moderators can edit or delete team posts.
  const canManage = viewerRole === "admin" || canModerateContent(user?.role);

  useEffect(() => {
    loadMoreAbortRef.current?.abort();
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setMoreError(null);
    setError(null);
    setPosts([]);
    setPage(1);
    setHasMore(false);
    setLoading(true);

    const controller = new AbortController();

    getTeamPosts(teamId, { page: 1, pageSize: PAGE_SIZE, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setPosts(response.items);
        setPage(response.page);
        setHasMore(response.hasMore);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Something went wrong");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      loadMoreAbortRef.current?.abort();
    };
  }, [teamId, attempt]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore) return;

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError(null);

    const controller = new AbortController();
    loadMoreAbortRef.current = controller;

    try {
      const response = await getTeamPosts(teamId, {
        page: page + 1,
        pageSize: PAGE_SIZE,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setPosts((current) => {
        const ids = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...response.items.filter((item) => !ids.has(item.id)),
        ];
      });
      setPage(response.page);
      setHasMore(response.hasMore);
    } catch (e: unknown) {
      if (controller.signal.aborted) return;
      setMoreError(e instanceof Error ? e.message : "Could not load more posts");
    } finally {
      if (!controller.signal.aborted) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [hasMore, page, teamId]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || loading || !hasMore || moreError) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadMore, loading, moreError]);

  function handleDelete(postId: string, authorId: string) {
    if (!canManage) return;
    setPendingDelete({ postId, authorId });
  }

  async function confirmDelete() {
    if (!canManage || !pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deletePost(pendingDelete.postId);
      setPosts((current) => current.filter((item) => item.id !== pendingDelete.postId));
      setPendingDelete(null);
    } catch (e) {
      setPendingDelete(null);
      setError(e instanceof Error ? e.message : "Could not delete post");
    } finally {
      setDeleting(false);
    }
  }

  async function handleEdit(postId: string) {
    if (!canManage) return;
    try {
      setEditingPost(await getPost(postId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this post");
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="text-sm text-red-500">{error}</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="rounded-full bg-post-blue px-4 py-1.5 text-sm font-bold text-post-white"
        >
          Retry
        </button>
      </div>
    );
  }
  if (loading) return <p>Loading posts…</p>;
  if (posts.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <MessageSquare className="size-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-foreground">
            No posts in this team yet.
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Posts shared by team members will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => {
        const p = post.author.profile;
        const authorName = [p?.name, p?.lastName].filter(Boolean).join(" ") || post.author.username;
        const avatarUrl = resolveAvatarUrl(p?.imageUrl);
        const team = post.team;

        return (
          <div key={post.id}>
            <PostCard
              authorName={authorName}
              username={post.author.username}
              avatarUrl={avatarUrl}
              time={relativeTime(post.createdAt)}
              content={post.content}
              category={post.category.name}
              team={team ? { name: team.name, slug: team.slug, imageUrl: team.imageUrl } : null}
              onOpenTeam={team ? () => router.push(`/team/${encodeURIComponent(team.slug)}`) : undefined}
              imageUrl={post.imageUrl ? `${API_URL}${post.imageUrl}` : undefined}
              likeCount={post.likeCount}
              commentCount={post.commentCount}
              liked={post.likedByMe}
              clampContent
              canManage={canManage}
              onOpen={() => router.push(`/dashboard/posts/${post.id}`)}
              onEdit={canManage ? () => void handleEdit(post.id) : undefined}
              onDelete={canManage ? () => handleDelete(post.id, post.author.id) : undefined}
              onLike={() => router.push(`/dashboard/posts/${post.id}`)} // replace with your like handler
              onComment={() => router.push(`/dashboard/posts/${post.id}#comments`)}
              onViewProfile={p?.id ? () => router.push(`/profile/${p.id}`) : undefined}
            />
          </div>
        );
      })}

      {moreError && (
        <div className="flex flex-col items-center gap-2 py-3 text-center">
          <p className="text-sm text-red-500">{moreError}</p>
          <button
            type="button"
            onClick={() => void loadMore()}
            className="rounded-full bg-post-blue px-4 py-1.5 text-sm font-bold text-post-white"
          >
            Retry
          </button>
        </div>
      )}

      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-3">
          {loadingMore ? (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading more posts...
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Load more
            </button>
          )}
        </div>
      )}

      {editingPost && (
        <CreatePost
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onUpdated={(updated) => {
            setPosts((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            );
            setEditingPost(null);
          }}
        />
      )}

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete post?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.authorId === user?.id
                ? "Delete this post? This cannot be undone."
                : "You are deleting another member's post as a moderator. This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}