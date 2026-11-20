"use client";

import { Eye, Heart, MessageCircle, MoreVertical, Pencil, Send, Trash2, User, Users, type LucideIcon} from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { API_URL } from "@/lib/api";

export type PostCardProps = {
  className?: string;
  authorName: string;
  username: string;
  time: string;
  content: string;
  category: string;
  team?: { name: string; slug: string; imageUrl?: string | null } | null;
  avatarUrl?: string;
  imageUrl?: string;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  clampContent?: boolean;
  /** Current viewer owns this post. */
  isOwner?: boolean;
  /** Content moderator/admin/superadmin: shows Edit/Delete on any post. */
  canManage?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  /** Opens the post detail page. Also powers the "View post" menu item. */
  onOpen?: () => void;
  /** Opens the author's profile. Also powers the "View profile" menu item. */
  onViewProfile?: () => void;
  /** Rendered when the viewer owns or can moderate the post. */
  onEdit?: () => void;
  /** Rendered when the viewer owns or can moderate the post. */
  onDelete?: () => void;
  /** Opens the team page. Also powers the team badge. */
  onOpenTeam?: () => void;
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

type MenuItemProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  danger?: boolean;
};

function MenuItem({ icon: Icon, label, onClick, danger }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] font-semibold text-post-text transition-colors hover:bg-post-hover",
        danger && "text-post-like hover:bg-post-like/10",
      )}
    >
      <Icon className="size-[18px]" aria-hidden="true" />
      {label}
    </button>
  );
}

export function PostCard({
  className,
  authorName,
  username,
  time,
  content,
  category,
  team,
  avatarUrl,
  imageUrl,
  likeCount,
  commentCount,
  liked,
  clampContent = true,
  isOwner = false,
  canManage = false,
  onLike,
  onComment,
  onShare,
  onOpen,
  onViewProfile,
  onOpenTeam,
  onEdit,
  onDelete,
}: PostCardProps) {
  const displayAvatarUrl = team
  ? team.imageUrl
    ? `${API_URL}/avatar/${encodeURIComponent(team.imageUrl)}`
    : undefined
  : avatarUrl;
  const displayName = team?.name ?? authorName;
  const displayHandle = team?.slug ?? username;
  const displayInitials = (team?.name ?? username).slice(0, 2).toUpperCase();
  const [menuOpen, setMenuOpen] = useState(false);
  const canManagePost = isOwner || canManage;
  const canEdit = canManagePost && Boolean(onEdit);
  const canDelete = canManagePost && Boolean(onDelete);
  const hasMenu = team
  ? Boolean(onOpenTeam || onOpen || canEdit || canDelete)
  : Boolean(onViewProfile || onOpen || canEdit || canDelete);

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
          <Avatar size="lg" className="shrink-0">
            {displayAvatarUrl ? <AvatarImage src={displayAvatarUrl} alt="" /> : null}
            <AvatarFallback className="bg-post-blue text-sm font-bold text-post-white">
              {displayInitials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            {team && onOpenTeam ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenTeam();
                }}
                className="block max-w-full truncate text-left text-[15px] font-bold text-post-text hover:underline"
              >
                {displayName}
              </button>
            ) : (
              <p className="truncate text-[15px] font-bold text-post-text">
                {displayName}
              </p>
            )}

            <p className="flex items-center gap-1 text-[15px] text-post-dim">
              <span className="truncate">@{displayHandle}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{time}</span>
            </p>
          </div>
        </div>

        {hasMenu && (
          <div onClick={(event) => event.stopPropagation()}>
            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
              <PopoverTrigger
                aria-label="Post options"
                className="grid size-9 shrink-0 place-items-center rounded-full text-post-dim transition-colors hover:bg-post-hover hover:text-post-text"
              >
                <MoreVertical className="size-5" aria-hidden="true" />
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={8}
                onClick={(event) => event.stopPropagation()}
                className="w-48 gap-0.5 bg-post-card p-1 text-post-text ring-post-border"
              >
                {team ? (
                  <>
                    {onOpenTeam && (
                      <MenuItem
                        icon={Users}
                        label="View team"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenTeam();
                        }}
                      />
                    )}

                    {onOpen && (
                      <MenuItem
                        icon={Eye}
                        label="View post"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpen();
                        }}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {onViewProfile && (
                      <MenuItem
                        icon={User}
                        label="View profile"
                        onClick={() => {
                          setMenuOpen(false);
                          onViewProfile();
                        }}
                      />
                    )}

                    {onOpen && (
                      <MenuItem
                        icon={Eye}
                        label="View post"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpen();
                        }}
                      />
                    )}

                  </>
                )}

                {canEdit && (
                  <MenuItem
                    icon={Pencil}
                    label="Edit post"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit?.();
                    }}
                  />
                )}

                {canDelete && (
                  <MenuItem
                    icon={Trash2}
                    label="Delete post"
                    danger
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.();
                    }}
                  />
                )}
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <p
          className={cn(
            "whitespace-pre-wrap text-[15px] leading-6 break-words text-post-text",
            clampContent && "line-clamp-4",
          )}
        >
          {content}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-full border border-post-border px-3 py-0.5 text-xs font-semibold text-post-blue">
            {category}
          </span>
        </div>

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
