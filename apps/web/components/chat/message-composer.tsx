"use client";

import { useRef, useState } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { sendChatMessage, type ChatMessage } from "@/lib/chat-api";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { getErrorMessage } from "./chat-utils";

const MAX_MESSAGE_LENGTH = 5000;

export function MessageComposer({
  conversationId,
  onSent,
}: {
  conversationId: string;
  onSent: (message: ChatMessage) => void;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const trimmed = draft.trim();
  const canSend = !sending && trimmed.length > 0 && trimmed.length <= MAX_MESSAGE_LENGTH;

  async function submitMessage() {
    if (!canSend) return;

    setSending(true);
    try {
      const message = await sendChatMessage(conversationId, trimmed);
      setDraft("");
      onSent(message);
      textareaRef.current?.focus();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submitMessage();
      }}
      className="border-t border-border/60 px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3 sm:pb-3.5"
    >
      <InputGroup className="min-h-20 max-h-40">
        <InputGroupTextarea
          ref={textareaRef}
          aria-label="Write a message"
          placeholder="Write a message…"
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          rows={2}
          aria-describedby="chat-composer-count"
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submitMessage();
            }
          }}
        />
        <InputGroupAddon align="block-end" className="justify-between border-t border-border/60">
          <InputGroupText id="chat-composer-count">
            {draft.length}/{MAX_MESSAGE_LENGTH}
          </InputGroupText>
          <InputGroupButton
            type="submit"
            size="icon-sm"
            aria-label="Send message"
            disabled={!canSend}
          >
            {sending
              ? <LoaderCircle className="animate-spin" aria-hidden="true" />
              : <Send aria-hidden="true" />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p className="mt-2 px-1 text-[11px] text-muted-foreground">
        Enter to send · Shift+Enter for a new line
      </p>
    </form>
  );
}
