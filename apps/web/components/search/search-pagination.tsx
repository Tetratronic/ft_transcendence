import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SearchPage } from "@/lib/search-api";

export function SearchPagination<T>({
  result,
  onPage,
}: {
  result: SearchPage<T>;
  onPage: (page: number) => void;
}) {
  if (result.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-3 border-t border-post-border px-4 py-4">
      <button
        type="button"
        onClick={() => onPage(result.page - 1)}
        disabled={result.page <= 1}
        className="inline-flex items-center gap-1 rounded-full border border-post-border px-3 py-1.5 text-sm font-bold text-post-text transition-colors hover:bg-post-hover disabled:opacity-40"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Previous
      </button>

      <span className="text-sm text-post-dim">
        Page {result.page} of {result.totalPages}
      </span>

      <button
        type="button"
        onClick={() => onPage(result.page + 1)}
        disabled={!result.hasMore}
        className="inline-flex items-center gap-1 rounded-full border border-post-border px-3 py-1.5 text-sm font-bold text-post-text transition-colors hover:bg-post-hover disabled:opacity-40"
      >
        Next
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}