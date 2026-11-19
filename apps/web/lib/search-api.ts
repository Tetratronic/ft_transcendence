import { apiFetch } from "@/lib/api-client";
import type { Post } from "@/lib/posts-api";

export type SearchSort = "newest" | "oldest" | "liked" | "commented";
export type SearchSource = "all" | "team" | "user";

export type SearchResponse = {
  data: Post[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  nextPage: number | null;
};

export type SearchInput = {
  q?: string;
  page?: number;
  category?: string | null;
  source?: SearchSource;
  sort?: SearchSort;
  hasImage?: boolean;
  signal?: AbortSignal;
};

export async function searchPosts(input: SearchInput = {}): Promise<SearchResponse> {
  const params = new URLSearchParams({
    page: String(input.page ?? 1),
    limit: "10",
    sort: input.sort ?? "newest",
    source: input.source ?? "all",
  });
  if (input.q) params.set("q", input.q);
  if (input.category) params.set("category", input.category);
  if (input.hasImage) params.set("hasImage", "true");

  const response = await apiFetch(`/search?${params.toString()}`, { signal: input.signal });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string | string[] };
      const first = Array.isArray(body.message) ? body.message[0] : body.message;
      if (typeof first === "string") message = first;
    } catch {
      // Ignore bodies that are not JSON.
    }
    throw new Error(message);
  }
  return response.json() as Promise<SearchResponse>;
}
