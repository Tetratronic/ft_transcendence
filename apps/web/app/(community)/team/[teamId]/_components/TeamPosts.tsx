"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
import { Button } from "@/components/ui/button";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/teamPostCard";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { getAvatarUrl, getFullName } from "@/lib/display-helpers";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost, getPost, relativeTime, type Post } from "@/lib/posts-api";
import { teamApi } from "../../_lib/team-api";
import type { TeamPostsPage, ViewerRole } from "../../_lib/types";

const PAGE_SIZE = 10;

type TeamPostsProps = {
  teamId: string;
  viewerRole: ViewerRole;
};

export default function TeamPosts({ teamId, viewerRole }: TeamPostsProps) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [pageState, setPageState] = useState({ teamId, page: 1 });
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data: TeamPostsPage | null;
    error: string | null;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ postId: string; authorId: string } | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  // Reset to page 1 automatically whenever teamId changes.
  const page = pageState.teamId === teamId ? pageState.page : 1;
  const setPage = (updater: (current: number) => number) =>
    setPageState((prev) => ({
      teamId,
      page: updater(prev.teamId === teamId ? prev.page : 1),
    }));

  const requestKey = `${teamId}:${page}:${reloadKey}`;
  const reload = () => setReloadKey((count) => count + 1);

  // Team admins/owners and global moderators can edit or delete team posts.
  const canManage = viewerRole === "admin" || canModerateContent(user?.role);

  useEffect(() => {
    const controller = new AbortController();

    teamApi
      .getTeamPosts(teamId, page, PAGE_SIZE, controller.signal)
      .then((json) => {
        if (controller.signal.aborted) return;

        // If the last post on this page was deleted, step back one page.
        if (json.items.length === 0 && page > 1) {
          setPageState({ teamId, page: page - 1 });
          return;
        }
        setResult({ key: requestKey, data: json, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || (err as Error)?.name === "AbortError") return;
        setResult({
          key: requestKey,
          data: null,
          error: err instanceof Error ? err.message : "Something went wrong",
        });
      });

    return () => controller.abort();
  }, [teamId, page, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.data ?? null;
  const error = actionError ?? (result?.key === requestKey ? result.error : null);

  function handleDelete(postId: string, authorId: string) {
    if (!canManage) return;
    setPendingDelete({ postId, authorId });
  }

  async function confirmDelete() {
    if (!canManage || !pendingDelete || deleting) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deletePost(pendingDelete.postId);
      setPendingDelete(null);
      reload();
    } catch (err) {
      setPendingDelete(null);
      setActionError(err instanceof Error ? err.message : "Could not delete post");
    } finally {
      setDeleting(false);
    }
  }

  async function handleEdit(postId: string) {
    if (!canManage) return;
    setActionError(null);
    try {
      setEditingPost(await getPost(postId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not load this post");
    }
  }

  if (error) return <p className="text-red-500">{error}</p>;
  if (!data && loading) return <p>Loading posts…</p>;
  if (!data || data.items.length === 0) {
    return (
      <p className="h-33 rounded-md border border-accent-foreground bg-muted/50 p-3">
        No posts in this team yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {data.items.map((post) => {
        const authorProfile = post.author.profile;
        const authorName = getFullName(
          authorProfile?.name,
          authorProfile?.lastName,
          post.author.username,
        );
        const avatarUrl = getAvatarUrl(authorProfile?.imageUrl);
        const team = post.team;

        return (
          <div key={post.id} className={loading ? "opacity-60 transition-opacity" : ""}>
            <PostCard
              authorName={authorName}
              username={post.author.username}
              avatarUrl={avatarUrl}
              time={relativeTime(post.createdAt)}
              content={post.content}
              category={post.category.name}
              team={team ? { name: team.name, slug: team.slug, imageUrl: team.imageUrl } : null}
              onOpenTeam={
                team ? () => router.push(`/team/${encodeURIComponent(team.slug)}`) : undefined
              }
              imageUrl={post.imageUrl ? `${API_URL}${post.imageUrl}` : undefined}
              likeCount={post.likeCount}
              commentCount={post.commentCount}
              liked={post.likedByMe}
              clampContent
              canManage={canManage}
              onOpen={() => router.push(`/dashboard/posts/${post.id}`)}
              onEdit={canManage ? () => void handleEdit(post.id) : undefined}
              onDelete={canManage ? () => handleDelete(post.id, post.author.id) : undefined}
              onLike={() => router.push(`/dashboard/posts/${post.id}`)}
              onComment={() => router.push(`/dashboard/posts/${post.id}#comments`)}
              onViewProfile={
                authorProfile ? () => router.push(`/profile/${authorProfile.id}`) : undefined
              }
            />
          </div>
        );
      })}

      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => current - 1)}
        >
          ← Previous
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {data.page} of {data.totalPages}
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={page >= data.totalPages || loading}
          onClick={() => setPage((current) => current + 1)}
        >
          Next →
        </Button>
      </div>

      {editingPost && (
        <CreatePost
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onUpdated={() => {
            setEditingPost(null);
            reload();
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
