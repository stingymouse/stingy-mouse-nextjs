"use client";

import React from "react";
import { Button } from "antd";

import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { cn } from "@/lib/utils";

export type ConversationMessageRecord = {
  pkey: string;
  content?: string;
  timestamp?: string;
  sender_id?: string;
};

export const DM_QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🔥", "🙏"];

/**
 * Ensures messages are ordered oldest-to-newest so the latest message always
 * sits at the bottom of the conversation pane (whether fetched newest-first
 * or oldest-first).
 */
export function sortMessagesChronologically<
  T extends { timestamp?: string },
>(messages: T[]): T[] {
  if (messages.length <= 1) {
    return messages;
  }

  const parsed = messages.map((msg, index) => ({
    msg,
    index,
    time: msg.timestamp ? Date.parse(msg.timestamp) : Number.NaN,
  }));

  const hasValidTimestamps = parsed.some((entry) => !Number.isNaN(entry.time));
  if (!hasValidTimestamps) {
    return messages;
  }

  return parsed
    .sort((a, b) => {
      if (Number.isNaN(a.time) && Number.isNaN(b.time)) {
        return a.index - b.index;
      }
      if (Number.isNaN(a.time)) return -1;
      if (Number.isNaN(b.time)) return 1;
      if (a.time !== b.time) return a.time - b.time;
      return a.index - b.index;
    })
    .map((entry) => entry.msg);
}

export type MessageConversationPanelProps = {
  messages: ConversationMessageRecord[];
  selfId: string | null;
  loading?: boolean;
  loadingText: string;
  emptyContent: React.ReactNode;
  value: string;
  onValueChange: (next: string) => void;
  onSend: () => void;
  sending?: boolean;
  disabled?: boolean;
  placeholder: string;
  sendLabel: string;
  previewLabel: string;
  draftRestoredText?: string | null;
  composerRows?: number;
  formatTimestamp?: (value: string | undefined) => string | null;
  messagesContainerClassName?: string;
  otherBubbleClassName?: string;
};

export function MessageConversationPanel({
  messages,
  selfId,
  loading = false,
  loadingText,
  emptyContent,
  value,
  onValueChange,
  onSend,
  sending = false,
  disabled = false,
  placeholder,
  sendLabel,
  previewLabel,
  draftRestoredText,
  composerRows = 4,
  formatTimestamp,
  messagesContainerClassName,
  otherBubbleClassName,
}: MessageConversationPanelProps) {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const lastMessageKey = messages[messages.length - 1]?.pkey ?? null;

  React.useEffect(() => {
    if (loading) {
      return;
    }
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [loading, messages.length, lastMessageKey]);

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (
    event,
  ) => {
    if (
      (event.metaKey || event.ctrlKey) &&
      event.key === "Enter" &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229 &&
      !disabled &&
      !sending
    ) {
      event.preventDefault();
      onSend();
    }
  };

  return (
    <>
      <div
        ref={scrollContainerRef}
        data-testid="message-scroll-container"
        className={cn(
          "flex max-h-[26rem] min-h-[14rem] flex-col overflow-y-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4",
          messagesContainerClassName,
        )}
      >
        {loading ? (
          <p className="m-0 text-sm text-[var(--sm-text-muted)]">{loadingText}</p>
        ) : messages.length > 0 ? (
          <div className="space-y-3">
            {messages.map((entry) => {
              const selfAuthored = Boolean(selfId && entry.sender_id === selfId);
              const timestamp = formatTimestamp?.(entry.timestamp);

              return (
                <div
                  key={entry.pkey}
                  className={cn(
                    "max-w-[85%] rounded-[var(--sm-radius-lg)] border px-4 py-3 text-sm leading-6 text-[var(--sm-text)]",
                    selfAuthored
                      ? "ml-auto border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
                      : cn(
                          "border-[var(--sm-border)] bg-[var(--sm-surface)] shadow-sm",
                          otherBubbleClassName,
                        ),
                  )}
                >
                  <MarkdownContent
                    content={entry.content ?? ""}
                    className="text-sm leading-6 text-inherit [&_p]:leading-6 [&_p+p]:mt-2"
                  />
                  {timestamp ? (
                    <p className="sm-numeral mt-2 mb-0 text-[11px] uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                      {timestamp}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          emptyContent
        )}
      </div>

      <div className="mt-4">
        {draftRestoredText && value.trim() ? (
          <p className="mb-2 text-xs text-[var(--sm-text-muted)]">
            {draftRestoredText}
          </p>
        ) : null}
        <EmojiTextArea
          rows={composerRows}
          value={value}
          onValueChange={onValueChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={disabled}
          quickPickChars={DM_QUICK_EMOJIS}
        />
        {!disabled && value.trim() ? (
          <div className="mt-2 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {previewLabel}
            </p>
            <MarkdownContent
              content={value}
              className="text-sm leading-7 text-[var(--sm-text-secondary)]"
            />
          </div>
        ) : null}
        <div className="mt-2 flex justify-end">
          <Button
            type="primary"
            loading={sending}
            disabled={disabled}
            onClick={onSend}
          >
            {sendLabel}
          </Button>
        </div>
      </div>
    </>
  );
}
