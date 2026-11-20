"use client";

import * as React from "react";
import { ArrowDown } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

type ScrollerContextValue = {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  autoScroll: boolean;
  isAtBottom: boolean;
  setIsAtBottom: (value: boolean) => void;
};

const ScrollerContext = React.createContext<ScrollerContextValue | null>(null);

function useScrollerContext() {
  const context = React.useContext(ScrollerContext);
  if (!context) {
    throw new Error("MessageScroller components must be used inside MessageScrollerProvider");
  }
  return context;
}

function MessageScrollerProvider({
  children,
  autoScroll = true,
}: React.PropsWithChildren<{ autoScroll?: boolean }>) {
  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const [isAtBottom, setIsAtBottom] = React.useState(true);

  return (
    <ScrollerContext.Provider value={{ viewportRef, autoScroll, isAtBottom, setIsAtBottom }}>
      {children}
    </ScrollerContext.Provider>
  );
}

function MessageScroller({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-scroller"
      className={cn("relative flex min-h-0 flex-col", className)}
      {...props}
    />
  );
}

function MessageScrollerViewport({
  className,
  onScroll,
  preserveScrollOnPrepend = false,
  children,
  ...props
}: React.ComponentProps<"div"> & { preserveScrollOnPrepend?: boolean }) {
  const { viewportRef, autoScroll, setIsAtBottom } = useScrollerContext();
  const snapshotRef = React.useRef({ height: 0, scrollTop: 0 });
  const initialRef = React.useRef(true);

  React.useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const { height, scrollTop } = snapshotRef.current;
    const nextHeight = viewport.scrollHeight;
    const heightDelta = nextHeight - height;

    if (initialRef.current) {
      initialRef.current = false;
      if (autoScroll) viewport.scrollTop = nextHeight;
    } else if (preserveScrollOnPrepend && heightDelta > 0) {
      const wasAtBottom = scrollTop + viewport.clientHeight >= height - 16;
      if (wasAtBottom && autoScroll) {
        viewport.scrollTop = nextHeight;
      } else {
        viewport.scrollTop = scrollTop + heightDelta;
      }
    } else if (autoScroll) {
      const wasAtBottom = scrollTop + viewport.clientHeight >= height - 16;
      if (wasAtBottom) viewport.scrollTop = nextHeight;
    }

    snapshotRef.current = {
      height: nextHeight,
      scrollTop: viewport.scrollTop,
    };
  }, [children, autoScroll, preserveScrollOnPrepend, viewportRef]);

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    const viewport = event.currentTarget;
    const atBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 16;
    setIsAtBottom(atBottom);
    snapshotRef.current.scrollTop = viewport.scrollTop;
    snapshotRef.current.height = viewport.scrollHeight;
    onScroll?.(event);
  }

  return (
    <div
      ref={viewportRef}
      data-slot="message-scroller-viewport"
      className={cn("min-h-0 flex-1 overflow-y-auto", className)}
      onScroll={handleScroll}
      {...props}
    >
      {children}
    </div>
  );
}

function MessageScrollerContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-scroller-content"
      className={cn("flex min-h-full flex-col", className)}
      {...props}
    />
  );
}

function MessageScrollerItem({
  className,
  messageId,
  scrollAnchor,
  ...props
}: React.ComponentProps<"div"> & {
  messageId?: string;
  scrollAnchor?: boolean;
}) {
  return (
    <div
      data-slot="message-scroller-item"
      data-message-id={messageId}
      data-scroll-anchor={scrollAnchor ? "true" : undefined}
      className={cn("min-w-0", className)}
      {...props}
    />
  );
}

function MessageScrollerButton({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { viewportRef, isAtBottom } = useScrollerContext();

  if (isAtBottom) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label="Scroll to latest message"
      className={cn("absolute bottom-4 right-4 z-10 rounded-full shadow-md", className)}
      onClick={() => {
        const viewport = viewportRef.current;
        if (viewport) viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
      }}
      {...props}
    >
      <ArrowDown aria-hidden="true" />
    </Button>
  );
}

export {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
};
