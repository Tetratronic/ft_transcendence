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
  /** Content moderator/admin: shows Edit/Delete on any post. */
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
        "flex items-center gap-2 rounded-full px-3 py-2 text-sm text-gray-400",
        className,
        active && "text-red-500",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("h-5 w-5", active && "fill-current")}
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
        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-base font-semibold text-white hover:bg-gray-800",
        danger && "text-red-500 hover:bg-gray-800",
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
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
        "w-full rounded-xl border border-gray-500 bg-black-900 p-4 text-white",
        onOpen && "cursor-pointer hover:bg-gray-900",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="lg" className="shrink-0">
            {displayAvatarUrl ? <AvatarImage src={displayAvatarUrl} alt="" /> : null}
            <AvatarFallback className="bg-red-600 text-sm font-bold text-white">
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
                className="block max-w-full truncate text-left text-base font-bold text-white hover:underline"
              >
                {displayName}
              </button>
            ) : (
              <p className="truncate text-base font-bold text-white">
                {displayName}
              </p>
            )}

            <p className="flex items-center gap-1 text-base text-gray-400">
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
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={8}
                onClick={(event) => event.stopPropagation()}
                className="w-48 gap-1 bg-gray-900 p-1 text-white"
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
            "whitespace-pre-wrap text-base leading-6 wrap-break-word text-white",
            clampContent && "max-h-40 overflow-hidden",
          )}
        >
          {content}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-full border border-gray-800 px-3 py-1 text-xs font-semibold text-red-500">
            {category}
          </span>
        </div>

        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="max-h-96 w-full rounded-xl border border-gray-800 object-cover"
          />
        )}
      </div>

      <div className="mt-3 flex items-center justify-evenly gap-1 border-t border-gray-800 pt-2">
        <ActionButton
          icon={MessageCircle}
          label="Comment"
          count={commentCount}
          onClick={onComment}
          className="hover:bg-gray-800 hover:text-red-500"
        />

        <ActionButton
          icon={Heart}
          label={liked ? "Unlike" : "Like"}
          count={likeCount}
          active={liked}
          onClick={onLike}
          className="hover:bg-gray-800 hover:text-red-500"
        />

        <ActionButton
          icon={Send}
          label="Share"
          onClick={handleShare}
          className="hover:bg-gray-800 hover:text-red-500"
        />
      </div>
    </article>
  );
}

export default PostCard;
