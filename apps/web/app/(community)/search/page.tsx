"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

import { SearchPagination } from "@/components/search/search-pagination";
import { UserResultCard } from "@/components/search/user-result-card";
import { CreatePost } from "@/components/ui/create-post";
import { PostCard } from "@/components/ui/post-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_URL } from "@/lib/api";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost, getCategories, likePost, relativeTime, unlikePost, type Category, type Post } from "@/lib/posts-api";
import { searchPosts, searchTeams, searchUsers, type SearchPage, type SearchResponse,type SearchSort, type SearchSource, type TeamSearchResponse, type UserSearchResponse} from "@/lib/search-api";
import TeamCard from "../team/components/TeamCard";

const SORTS: { label: string; value: SearchSort }[] = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Most liked", value: "liked" },
  { label: "Most commented", value: "commented" },
];

const SOURCES: { label: string; value: SearchSource }[] = [
  { label: "All posts", value: "all" },
  { label: "Personal posts", value: "user" },
  { label: "Team posts", value: "team" },
];

type SearchTab = "posts" | "people" | "teams";

const TABS: { label: string; value: SearchTab }[] = [
  { label: "Posts", value: "posts" },
  { label: "People", value: "people" },
  { label: "Teams", value: "teams" },
];

const TAB_LABELS: Record<SearchTab, { one: string; many: string }> = {
  posts: { one: "post", many: "posts" },
  people: { one: "person", many: "people" },
  teams: { one: "team", many: "teams" },
};

type AppliedSearch = {
  tab: SearchTab;
  q: string;
  category: string;
  source: SearchSource;
  sort: SearchSort;
  hasImage: boolean;
};

export default function SearchPage() {
  const router = useRouter();
  const { user: currentUser } = useCurrentUser();
  const canManagePosts = canModerateContent(currentUser?.role);

  const [tab, setTab] = useState<SearchTab>("posts");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState<SearchSource>("all");
  const [sort, setSort] = useState<SearchSort>("newest");
  const [hasImage, setHasImage] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [postResult, setPostResult] = useState<SearchResponse | null>(null);
  const [userResult, setUserResult] = useState<UserSearchResponse | null>(null);
  const [teamResult, setTeamResult] = useState<TeamSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const [applied, setApplied] = useState<AppliedSearch | null>(null);

  function applyFilters() {
    const q = query.trim();

    if (tab !== "posts" && q === "") {
      setError("Type something to search.");
      return;
    }

    setPage(1);
    setApplied({ tab, q, category, source, sort, hasImage });
  }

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
    if (!applied) {
      setPostResult(null);
      setUserResult(null);
      setTeamResult(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLikeError(null);
    setActionError(null);

    void (async () => {
      try {
        if (applied.tab === "posts") {
          const response = await searchPosts({
            q: applied.q,
            page,
            category: applied.category,
            source: applied.source,
            sort: applied.sort,
            hasImage: applied.hasImage,
            signal: controller.signal,
          });
          if (!controller.signal.aborted) setPostResult(response);
        } else if (applied.tab === "people") {
          const response = await searchUsers({
            q: applied.q,
            page,
            signal: controller.signal,
          });
          if (!controller.signal.aborted) setUserResult(response);
        } else {
          const response = await searchTeams({
            q: applied.q,
            page,
            signal: controller.signal,
          });
          if (!controller.signal.aborted) setTeamResult(response);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not search.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [applied, page, attempt]);

  function changeTab(nextTab: SearchTab) {
    if (nextTab === tab) return;

    setTab(nextTab);
    setPage(1);
    setError(null);
    setLikeError(null);
    setActionError(null);
  }

  async function handleLike(post: Post) {
    const wasLiked = post.likedByMe;
    setLikeError(null);

    setPostResult((current) =>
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

      setPostResult((current) =>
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
      setPostResult((current) =>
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
    const message = post.authorId === currentUser?.id
      ? "Delete this post? This cannot be undone."
      : "You are deleting another member's post as a moderator. This cannot be undone.";
    if (!window.confirm(message)) return;

    setActionError(null);

    try {
      await deletePost(post.id);

      setPostResult((current) =>
        current
          ? {
              ...current,
              data: current.data.filter((item) => item.id !== post.id),
              total: Math.max(0, current.total - 1),
            }
          : current,
      );

      if (postResult && postResult.data.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete this post.",
      );
    }
  }

  const posts = postResult?.data ?? [];
  const people = userResult?.data ?? [];
  const teams = teamResult?.data ?? [];

  const activeResult: SearchPage<unknown> | null =
    applied?.tab === tab
      ? tab === "posts"
        ? postResult
        : tab === "people"
          ? userResult
          : teamResult
      : null;

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-post-bg text-post-text">
      <div className="sticky top-16 z-20 border-b border-post-border bg-post-bg/95 md:bg-post-bg/85 px-4 py-3 md:backdrop-blur-sm">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-post-dim"
            aria-hidden="true"
          />

          <input
            type="search"
            role="searchbox"
            aria-label="Search posts, people or teams"
            placeholder="Search posts, people or teams"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyFilters();
              }
            }}
            className="h-10 w-full rounded-full border border-post-border bg-post-card pl-9 pr-10 text-[15px] text-post-text outline-none placeholder:text-post-dim focus:border-post-blue"
          />

          {loading && (
            <LoaderCircle
              className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-post-dim"
              aria-hidden="true"
            />
          )}
        </div>

        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Search type"
        >
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={tab === item.value}
              onClick={() => changeTab(item.value)}
              className={
                tab === item.value
                  ? "h-9 rounded-full bg-post-blue px-4 text-sm font-bold text-post-white transition-colors"
                  : "h-9 rounded-full border border-post-border bg-post-card px-4 text-sm font-semibold text-post-text transition-colors hover:bg-post-hover"
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab !== "posts" && (
          <button
            type="button"
            onClick={applyFilters}
            disabled={query.trim() === ""}
            className="mt-2 h-9 rounded-full bg-post-blue px-4 text-sm font-bold text-post-white disabled:opacity-50"
          >
            Search
          </button>
        )}

        {tab === "posts" && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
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
                }}
                className="size-4 accent-post-blue"
              />
              With image
            </label>

            <button
              type="button"
              onClick={applyFilters}
              className="h-9 rounded-full bg-post-blue px-4 text-sm font-bold text-post-white"
            >
              Apply filters
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-b border-post-border px-4 py-3">
        <h1 className="text-[15px] font-bold text-post-text">Search results</h1>

        {activeResult && !loading && (
          <p className="text-sm text-post-dim">
            {activeResult.total}{" "}
            {activeResult.total === 1
              ? TAB_LABELS[tab].one
              : TAB_LABELS[tab].many}
          </p>
        )}
      </div>

      {(likeError || actionError) && (
        <p className="border-b border-post-border px-4 py-2 text-sm text-red-500">
          {likeError ?? actionError}
        </p>
      )}

      {!applied || applied.tab !== tab ? (
        <p className="p-10 text-center text-sm text-post-dim">
          {tab === "posts"
            ? "Choose your filters and press Apply."
            : `Type to search ${tab} and press Search.`}
        </p>
      ) : loading ? (
        <div className="flex flex-col gap-3 p-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className={
                tab === "posts"
                  ? "h-44 animate-pulse rounded-3xl bg-post-card"
                  : "h-24 animate-pulse rounded-2xl bg-post-card"
              }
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
      ) : tab === "posts" ? (
        posts.length === 0 ? (
          <p className="p-10 text-center text-sm text-post-dim">
            {applied?.q
              ? `No posts found for "${applied.q}".`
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
                            router.push(
                              `/team/${encodeURIComponent(team.slug)}`,
                            )
                        : undefined
                    }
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
                    onViewProfile={
                      profileId
                        ? () => router.push(`/profile/${profileId}`)
                        : undefined
                    }
                    onShare={() => handleShare(post)}
                    isOwner={currentUser?.id === post.authorId}
                    canManage={canManagePosts}
                    onEdit={() => setEditingPost(post)}
                    onDelete={() => void handleDelete(post)}
                  />
                );
              })}
            </div>

            {postResult && (
              <SearchPagination result={postResult} onPage={setPage} />
            )}
          </>
        )
      ) : tab === "people" ? (
        people.length === 0 ? (
          <p className="p-10 text-center text-sm text-post-dim">
            {applied?.q
              ? `No people found for "${applied.q}".`
              : "No people found."}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {people.map((user) => (
                <UserResultCard key={user.id} user={user} />
              ))}
            </div>

            {userResult && (
              <SearchPagination result={userResult} onPage={setPage} />
            )}
          </>
        )
      ) : teams.length === 0 ? (
        <p className="p-10 text-center text-sm text-post-dim">
          {applied?.q
            ? `No teams found for "${applied.q}".`
            : "No teams found."}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
            {teams.map((team) => (
              <div key={team.id} className="min-w-0 overflow-hidden rounded-xl">
                <TeamCard
                  teamId={team.id}
                  name={team.name}
                  imageUrl={team.imageUrl}
                  category={team.category}
                  status={team.status}
                  country={team.country}
                  slug={team.slug}
                />
              </div>
            ))}
          </div>

          {teamResult && (
            <SearchPagination result={teamResult} onPage={setPage} />
          )}
        </>
      )}

      {editingPost && (
        <CreatePost
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onUpdated={(updated) => {
            setPostResult((current) =>
              current
                ? {
                    ...current,
                    data: current.data.map((item) =>
                      item.id === updated.id ? updated : item,
                    ),
                  }
                : current,
            );
            setEditingPost(null);
          }}
        />
      )}
    </div>
  );
}