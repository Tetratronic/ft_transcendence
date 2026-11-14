"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, MessageCircle, Trash2, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { API_URL } from "@/lib/api";
import {
  createComment,
  deleteComment,
  getComments,
  relativeTime,
  type Comment,
  type CreatedComment,
} from "@/lib/posts-api";
import { cn } from "@/lib/utils";
import { canModerateContent, type GlobalRole } from "@/lib/moderation-permissions";
import { ConfirmAction } from "@/components/moderation/confirm-action";

export type CommentUser = {
  id: string;
  username: string;
  role?: GlobalRole;
  avatarUrl?: string;
};

export type CommentsProps = {
  postId: string;
  currentUser?: CommentUser | null;
  onCountChange?: (count: number) => void;
  className?: string;
};

function avatarUrl(imageUrl: string | null | undefined) {
  return imageUrl
    ? `${API_URL}/avatar/${encodeURIComponent(imageUrl)}`
    : undefined;
}

function initials(username: string) {
  return username.slice(0, 2).toUpperCase();
}

type CommentFormProps = {
  postId: string;
  currentUser?: CommentUser | null;
  onCreated: (comment: CreatedComment) => void;
  className?: string;
};

export function CommentForm({
  postId,
  currentUser,
  onCreated,
  className,
}: CommentFormProps) {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    Boolean(currentUser) && value.trim().length > 0 && !submitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || !currentUser) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createComment(postId, value.trim());
      onCreated(created);
      setValue("");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not post your reply.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex gap-3 border-b border-post-border px-4 py-3",
        className,
      )}
    >
      {currentUser ? (
        <Avatar size="lg" className="shrink-0">
          {currentUser.avatarUrl ? (
            <AvatarImage src={currentUser.avatarUrl} alt="" />
          ) : null}
          <AvatarFallback>{initials(currentUser.username)}</AvatarFallback>
        </Avatar>
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-post-disabled text-post-dim">
          <User className="size-5" aria-hidden="true" />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={currentUser ? "Post your reply" : "Sign in to reply"}
            disabled={!currentUser || submitting}
            rows={1}
            maxLength={500}
            className="min-h-10 flex-1 resize-none bg-transparent text-xl leading-7 text-post-text outline-none placeholder:text-post-dim disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!canSubmit}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[15px] font-bold transition-colors",
              canSubmit
                ? "bg-post-blue text-post-white hover:bg-post-blue/90"
                : "cursor-not-allowed bg-post-disabled text-post-dim",
            )}
          >
            {submitting && (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            Reply
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-sm text-red-500">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

export function CommentSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex gap-3 border-b border-post-border px-4 py-3",
        className,
      )}
    >
      <Skeleton className="size-10 shrink-0 rounded-full bg-post-card" />
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <Skeleton className="h-3 w-32 bg-post-card" />
        <Skeleton className="h-3 w-full bg-post-card" />
        <Skeleton className="h-3 w-2/3 bg-post-card" />
      </div>
    </div>
  );
}

type CommentCardProps = {
  comment: Comment;
  currentUserId?: string;
  currentUserRole?: GlobalRole;
  deleting?: boolean;
  onDelete: (commentId: string) => void;
  className?: string;
};

export function CommentCard({
  comment,
  currentUserId,
  currentUserRole,
  deleting,
  onDelete,
  className,
}: CommentCardProps) {
  const isOwn = currentUserId === comment.author.id;
  const image = avatarUrl(comment.author.avatar);

  return (
    <article
      className={cn(
        "flex gap-3 border-b border-post-border px-4 py-3 transition-colors hover:bg-post-hover",
        className,
      )}
    >
      <Avatar size="lg" className="shrink-0">
        {image ? <AvatarImage src={image} alt="" /> : null}
        <AvatarFallback>{initials(comment.author.username)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[15px]">
          <span className="truncate font-bold text-post-text">
            @{comment.author.username}
          </span>
          <span aria-hidden="true" className="text-post-dim">
            ·
          </span>
          <span className="shrink-0 text-post-dim">
            {relativeTime(comment.createdAt)}
          </span>

          {(isOwn || canModerateContent(currentUserRole)) && (
            <button
              type="button"
              onClick={() => onDelete(comment.id)}
              disabled={deleting}
              aria-label="Delete comment"
              className="ml-auto grid size-8 shrink-0 place-items-center rounded-full text-post-dim transition-colors hover:bg-post-like/10 hover:text-post-like disabled:opacity-50"
            >
              {deleting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-6 text-post-text">
          {comment.content}
        </p>
      </div>
    </article>
  );
}

export function Comments({
  postId,
  currentUser,
  onCountChange,
  className,
}: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const countChangeRef = useRef(onCountChange);

  useEffect(() => {
    countChangeRef.current = onCountChange;
  }, [onCountChange]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setMoreError(null);
    setActionError(null);
    setComments([]);
    setPage(1);
    setHasMore(false);

    getComments(postId, 1, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setComments(response.data);
        setPage(response.page);
        setHasMore(response.hasMore);
        countChangeRef.current?.(response.total);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Could not load comments.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [postId, attempt]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    setMoreError(null);
    try {
      const response = await getComments(postId, page + 1);
      setComments((current) => {
        const ids = new Set(current.map((comment) => comment.id));
        return [
          ...current,
          ...response.data.filter((comment) => !ids.has(comment.id)),
        ];
      });
      setPage(response.page);
      setHasMore(response.hasMore);
    } catch (err: unknown) {
      setMoreError(
        err instanceof Error ? err.message : "Could not load more comments.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function handleCreated(comment: CreatedComment) {
    setComments((current) => [comment, ...current]);
    countChangeRef.current?.(comment.commentCount);
  }

  async function handleDelete(commentId: string) {
    setDeletingId(commentId);
    setActionError(null);
    try {
      const result = await deleteComment(postId, commentId);
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId),
      );
      countChangeRef.current?.(result.commentCount);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete this comment.",
      );
      throw err;
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      id="comments"
      className={cn("scroll-mt-32 border-t border-post-border", className)}
    >
      <CommentForm
        postId={postId}
        currentUser={currentUser}
        onCreated={handleCreated}
      />
      {confirmDeleteId && <ConfirmAction title="Delete this comment?" description="This reply will be permanently removed." label="Delete comment" onClose={() => setConfirmDeleteId(null)} onConfirm={() => handleDelete(confirmDeleteId)} />}

      {actionError && (
        <p
          role="alert"
          className="border-b border-post-border px-4 py-2 text-sm text-red-500"
        >
          {actionError}
        </p>
      )}

      {loading ? (
        <>
          <CommentSkeleton />
          <CommentSkeleton />
          <CommentSkeleton />
        </>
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
      ) : comments.length === 0 ? (
        <div className="flex flex-col items-center gap-2 p-10 text-center">
          <MessageCircle className="size-6 text-post-dim" aria-hidden="true" />
          <p className="text-sm text-post-dim">
            No comments yet. Start the conversation.
          </p>
        </div>
      ) : (
        <>
          {comments.map((comment) => (
            <CommentCard
              key={comment.id}
              comment={comment}
              currentUserId={currentUser?.id}
              currentUserRole={currentUser?.role}
              deleting={deletingId === comment.id}
              onDelete={setConfirmDeleteId}
            />
          ))}

          {hasMore && (
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className="flex w-full items-center justify-center gap-2 border-b border-post-border px-4 py-3 text-sm font-bold text-post-blue transition-colors hover:bg-post-hover disabled:opacity-50"
            >
              {loadingMore && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {loadingMore ? "Loading..." : "Load more comments"}
            </button>
          )}

          {moreError && (
            <p
              role="alert"
              className="border-b border-post-border px-4 py-2 text-sm text-red-500"
            >
              {moreError}
            </p>
          )}
        </>
      )}
    </section>
  );
}

export default Comments;
