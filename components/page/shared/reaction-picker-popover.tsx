"use client";

import React from "react";
import { SmileOutlined } from "@ant-design/icons";

import {
  REACTION_PALETTE,
  REACTION_POPULAR,
  type ReactionChip,
} from "@/components/page/shared/discussion-reactions";
import { cn } from "@/lib/utils";

type ReactionPickerPopoverProps = {
  activeReactions: ReactionChip[];
  disabled?: boolean;
  label?: string;
  onSelect: (emoji: string) => void | Promise<void>;
  compact?: boolean;
};

const EXTENDED_REACTIONS = REACTION_PALETTE.slice(REACTION_POPULAR.length);

export function ReactionPickerPopover({
  activeReactions,
  disabled = false,
  label = "Add reaction",
  onSelect,
  compact = false,
}: ReactionPickerPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const myEmojis = React.useMemo(
    () =>
      new Set(
        activeReactions.filter((chip) => chip.mine).map((chip) => chip.emoji),
      ),
    [activeReactions],
  );

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handlePick = (emoji: string) => {
    setOpen(false);
    void onSelect(emoji);
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center gap-1 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-55",
          compact ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-xs",
          open && "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]",
        )}
      >
        <SmileOutlined aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={label}
          data-testid="reaction-picker-popover"
          className="animate-in fade-in-0 zoom-in-95 absolute bottom-full left-0 z-40 mb-2 w-60 origin-bottom-left rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-2 shadow-[var(--sm-shadow-hover)] duration-150"
        >
          <div className="grid grid-cols-6 gap-1">
            {REACTION_POPULAR.map((emoji) => {
              const selected = myEmojis.has(emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React with ${emoji}`}
                  aria-pressed={selected}
                  onClick={() => handlePick(emoji)}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] text-base transition hover:scale-110 hover:bg-[var(--sm-surface-tint)] active:scale-95",
                    selected &&
                      "bg-[var(--sm-surface-tint)] ring-1 ring-inset ring-[var(--sm-brand-500)]",
                  )}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              );
            })}
          </div>

          <div className="my-1.5 h-px bg-[var(--sm-border-subtle)]" />

          <div className="grid grid-cols-6 gap-1">
            {EXTENDED_REACTIONS.map((emoji) => {
              const selected = myEmojis.has(emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React with ${emoji}`}
                  aria-pressed={selected}
                  onClick={() => handlePick(emoji)}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] text-base transition hover:scale-110 hover:bg-[var(--sm-surface-tint)] active:scale-95",
                    selected &&
                      "bg-[var(--sm-surface-tint)] ring-1 ring-inset ring-[var(--sm-brand-500)]",
                  )}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
