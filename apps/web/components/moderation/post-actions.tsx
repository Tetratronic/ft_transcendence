"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { CurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { canModerateContent } from "@/lib/moderation-permissions";
import { deletePost } from "@/lib/posts-api";
import { ConfirmAction } from "./confirm-action";
import { BanUserButton } from "./ban-user-button";

export function PostActions({
  post,
  user,
  onDeleted,
}: {
  post: { id: string; authorId: string };
  user: CurrentUser | null;
  onDeleted: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!user || (post.authorId !== user.id && !canModerateContent(user.role)))
    return null;
  return (
    <div
      className="flex shrink-0 flex-wrap items-center gap-1"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <BanUserButton userId={post.authorId} actor={user} />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete post"
        title="Delete post"
        className="text-muted-foreground hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      {confirming && (
        <ConfirmAction
          title="Delete this post?"
          description={`${post.authorId !== user.id ? "You are removing another member’s post as a moderator. " : ""}The post and its replies will be permanently removed.`}
          label="Delete post"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await deletePost(post.id);
            onDeleted();
          }}
        />
      )}
    </div>
  );
}
