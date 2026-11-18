"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, MessagesSquare } from "lucide-react";
import { getFriends } from "@/app/(community)/friends/friends-api";
import type { Friendship } from "@/app/(community)/friends/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { friendDisplayName, getErrorMessage, initials } from "./chat-utils";

type FriendsState = "loading" | "error" | "ready";

export function NewChatSheet({
  open,
  onOpenChange,
  onStartConversation,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartConversation: (friendship: Friendship) => Promise<void>;
}) {
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [friendsState, setFriendsState] = useState<FriendsState>("loading");
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [friendSearch, setFriendSearch] = useState("");
  const [creatingFriendId, setCreatingFriendId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setFriendsState("loading");
    setFriendsError(null);
    setCreateError(null);

    void getFriends()
      .then((result) => {
        if (!active) return;
        setFriends(result.filter((friendship) => friendship.status === "ACCEPTED"));
        setFriendsState("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFriendsError(getErrorMessage(error));
        setFriendsState("error");
      });

    return () => {
      active = false;
    };
  }, [open]);

  const filteredFriends = useMemo(() => {
    const query = friendSearch.trim().toLocaleLowerCase();
    if (!query) return friends;
    return friends.filter((friendship) =>
      `${friendship.friend.username} ${friendship.friend.profile?.name ?? ""}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [friends, friendSearch]);

  async function startConversation(friendship: Friendship) {
    setCreatingFriendId(friendship.friend.id);
    setCreateError(null);
    try {
      await onStartConversation(friendship);
      onOpenChange(false);
    } catch (error) {
      setCreateError(getErrorMessage(error));
    } finally {
      setCreatingFriendId(null);
    }
  }


}
