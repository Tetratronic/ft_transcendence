"use client";

import {
  Heart,
  MessageCircle,
  Send,
  type LucideIcon,
} from "lucide-react";
import { type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

export type PostCardProps = {
  className?: string;
  authorName: string;
  username: string;
  time: string;
  title: string;
  content: string;
  category: string;
  avatarUrl?: string;
  imageUrl?: string;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  clampContent?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onOpen?: () => void;
};

type ActionButtonProps = {
  icon: LucideIcon;
  label: string;
  count?: number;
  active?: boolean;
  className?: string;
  onClick?: () => void;
};

function ActionButton({
  icon: Icon,
  label,
  count,
  active,
  className,
  onClick,
}: ActionButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] text-post-dim transition-colors",
        className,
        active && "text-post-like",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-[18px]", active && "fill-current")}
      />
      {typeof count === "number" && <span>{count}</span>}
    </button>
  );
}

export function PostCard({
  className,
  authorName,
  username,
  time,
  title,
  content,
  category,
  avatarUrl,
  imageUrl,
  likeCount,
  commentCount,
  liked,
  clampContent = true,
  onLike,
  onComment,
  onShare,
  onOpen,
}: PostCardProps) {
  const initials = username.slice(0, 2).toUpperCase();

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!onOpen || event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  }

  function handleShare() {
    if (onShare) {
      onShare();
      return;
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
    }
  }

  return (
    <article
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      role={onOpen ? "link" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      className={cn(
        "w-full rounded-3xl border border-post-border bg-post-card p-4 text-post-text transition-colors",
        onOpen &&
          "cursor-pointer hover:bg-post-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-post-blue",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {avatarUrl ? (
            // Arbitrary remote/local avatars are not in next.config remotePatterns.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt=""
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-full border border-post-border object-cover"
            />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-post-blue text-sm font-bold text-post-white">
              {initials}
            </span>
          )}

          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-post-text">
              {authorName}
            </p>
            <p className="flex items-center gap-1 text-[15px] text-post-dim">
              <span className="truncate">@{username}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{time}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <h3 className="text-[15px] font-bold break-words text-post-text">
          {title}
        </h3>

        <p
          className={cn(
            "whitespace-pre-wrap text-[15px] leading-6 break-words text-post-text",
            clampContent && "line-clamp-4",
          )}
        >
          {content}
        </p>

        <span className="w-fit rounded-full border border-post-border px-3 py-0.5 text-xs font-semibold text-post-blue">
          {category}
        </span>

        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="max-h-[510px] w-full rounded-2xl border border-post-border object-cover"
          />
        )}
      </div>

      <div className="mt-3 flex items-center justify-evenly gap-1 border-t border-post-border pt-2">
        <ActionButton
          icon={MessageCircle}
          label="Comment"
          count={commentCount}
          onClick={onComment}
          className="hover:bg-post-blue/10 hover:text-post-blue"
        />

        <ActionButton
          icon={Heart}
          label={liked ? "Unlike" : "Like"}
          count={likeCount}
          active={liked}
          onClick={onLike}
          className="hover:bg-post-like/10 hover:text-post-like"
        />

        <ActionButton
          icon={Send}
          label="Share"
          onClick={handleShare}
          className="hover:bg-post-blue/10 hover:text-post-blue"
        />
      </div>
    </article>
  );
}

export default PostCard;
