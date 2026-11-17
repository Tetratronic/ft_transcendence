"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
// adjust these imports to your project
import { PostCard } from "@/components/ui/post-card";
import { API_URL } from "@/lib/api";
import { relativeTime } from "@/lib/posts-api";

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

export default function TeamPosts({ teamId }: { teamId: string }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_URL}/posts/team/${encodeURIComponent(teamId)}?page=${page}&pageSize=${PAGE_SIZE}`,
        { credentials: "include" },
      );
      if (!res.ok) throw new Error(`Failed to load posts (${res.status})`);
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [teamId, page]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setPage(1); }, [teamId]);

  if (error) return <p className="text-red-500">{error}</p>;
  if (!data && loading) return <p>Loading posts…</p>;
  if (!data || data.items.length === 0) return <p>No posts in this team yet.</p>;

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
              isOwner={false}
              onLike={() => router.push(`/post/${post.id}`)}      // replace with your like handler
              onComment={() => router.push(`/post/${post.id}#comments`)}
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
    </div>
  );
}