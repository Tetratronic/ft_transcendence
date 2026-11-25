"use client";

import { useCallback, useEffect, useState } from "react";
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
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/teamPostCard";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost, getPost, relativeTime, type Post } from "@/lib/posts-api";
import type { ViewerRole } from "../settings/_lib/types";

const PAGE_SIZE = 10;

type TeamPost = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    profile: { id: string; name: string | null; lastName: string | null; imageUrl: string | null } | null;
  };
  category: { name: string };
  team: { name: string; slug: string; imageUrl: string | null } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

type Page = { items: TeamPost[]; page: number; total: number; totalPages: number };

type Props = {
  teamId: string;
  viewerRole: ViewerRole; // "admin" (owner/admin) | "member" | "visitor"
};

export default function TeamPosts({ teamId, viewerRole }: Props) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ postId: string; authorId: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Team admins/owner and content moderators can edit or delete team posts.
  const canManage = viewerRole === "admin" || canModerateContent(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_URL}/posts/team/${encodeURIComponent(teamId)}?page=${page}&pageSize=${PAGE_SIZE}`,
        { credentials: "include" },
      );
      if (!res.ok) throw new Error(`Failed to load posts (${res.status})`);
      const json: Page = await res.json();
      // If we deleted the last post on this page, step back one page.
      if (json.items.length === 0 && page > 1) {
        setPage((n) => n - 1);
        return;
      }
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [teamId, page]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setPage(1); }, [teamId]);

  function handleDelete(postId: string, authorId: string) {
    if (!canManage) return;
    setPendingDelete({ postId, authorId });
  }

  async function confirmDelete() {
    if (!canManage || !pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deletePost(pendingDelete.postId);
      setPendingDelete(null);
      await load();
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

  if (error) return <p className="text-red-500">{error}</p>;
  if (!data && loading) return <p>Loading posts…</p>;
  if (!data || data.items.length === 0) return <p className="bg-muted/50  border rounded-md  h-33 p-3 border-accent-foreground" >No posts in this team yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      {data.items.map((post) => {
        const p = post.author.profile;
        const authorName = [p?.name, p?.lastName].filter(Boolean).join(" ") || post.author.username;
        const avatarUrl = p?.imageUrl ? `${API_URL}${p.imageUrl}` : undefined;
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
              onViewProfile={p ? () => router.push(`/profile/${p.id}`) : undefined}
            />
          </div>
        );
      })}

      <div className="flex items-center justify-between pt-2">
        <button disabled={page <= 1 || loading} onClick={() => setPage((n) => n - 1)}>
          ← Previous
        </button>
        <span>
          Page {data.page} of {data.totalPages}
        </span>
        <button disabled={page >= data.totalPages || loading} onClick={() => setPage((n) => n + 1)}>
          Next →
        </button>
      </div>

      {editingPost && (
        <CreatePost
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onUpdated={() => {
            setEditingPost(null);
            void load();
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