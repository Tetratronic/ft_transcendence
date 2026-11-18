import Link from "next/link";
import { AlertCircle, MessageCircle, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

type ConversationListState = "loading" | "error" | "empty";

function ConversationList({ state }: { state: ConversationListState }) {
  if (state === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading conversations"
        aria-busy="true"
        className="space-y-4 p-4"
      >
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (state === "error") {
    return (
      <Empty className="min-h-64 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Conversations couldn’t load</EmptyTitle>
          <EmptyDescription>
            Refresh this page to try again.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Empty className="min-h-64 border-0 px-5">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <MessagesSquare aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No conversations yet</EmptyTitle>
        <EmptyDescription>
          Start a direct conversation with one of your friends.
        </EmptyDescription>
      </EmptyHeader>
      <Button
        render={<Link href="/friends" />}
        nativeButton={false}
        variant="outline"
        size="sm"
      >
        Find friends
      </Button>
    </Empty>
  );
}

export function ChatShell({
  conversationState = "empty",
}: {
  conversationState?: ConversationListState;
}) {
  return (
    <main className="flex min-h-[calc(100dvh-4rem)] min-w-0 flex-1">
      <section
        aria-label="Conversations"
        className="flex min-h-0 w-full min-w-0 flex-col border-r border-border/60 md:w-80 md:shrink-0"
      >
        <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border/60 px-4 sm:px-5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight">Messages</h1>
            <p className="text-xs text-muted-foreground">Direct conversations</p>
          </div>
          <Button
            render={<Link href="/friends" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
          >
            New chat
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ConversationList state={conversationState} />
        </div>
      </section>

      <section
        aria-label="Selected conversation"
        className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex"
      >
        <Empty className="m-4 flex-1 border border-dashed border-border/70 bg-card/30">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageCircle aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Select a conversation</EmptyTitle>
            <EmptyDescription>
              Choose a direct conversation from your inbox to see messages here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </section>
    </main>
  );
}
