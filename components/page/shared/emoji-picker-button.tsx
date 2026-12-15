"use client";

import * as React from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { searchEmojis } from "@/lib/emoji";
import { cn } from "@/lib/utils";

type Props = {
  onPick: (char: string) => void;
};

export function EmojiPickerButton({ onPick }: Props) {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).emoji;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const categories = React.useMemo(() => searchEmojis(query), [query]);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const handlePick = React.useCallback(
    (char: string) => {
      onPick(char);
      setOpen(false);
      setQuery("");
    },
    [onPick],
  );

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        aria-label={messages.open}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-sm transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)]"
      >
        <span aria-hidden="true">😀</span>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={messages.open}
          className="absolute bottom-full left-0 z-30 mb-2 w-72 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-3 shadow-[0_18px_45px_rgba(15,23,42,0.12)]"
        >
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={messages.search}
            aria-label={messages.search}
            className="mb-2 w-full rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-1.5 text-sm text-[var(--sm-text)] outline-none focus:border-[var(--sm-brand-500)]"
          />
          <div className="max-h-56 overflow-y-auto pr-1">
            {categories.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--sm-text-muted)]">
                {messages.noResults}
              </p>
            ) : (
              categories.map((category) => (
                <div key={category.id} className="mb-2 last:mb-0">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {category.label}
                  </p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {category.emojis.map((emoji) => (
                      <button
                        key={emoji.name}
                        type="button"
                        title={`:${emoji.name}:`}
                        aria-label={emoji.name}
                        onClick={() => handlePick(emoji.char)}
                        className={cn(
                          "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] text-lg transition hover:bg-[var(--sm-surface-tint)]",
                        )}
                      >
                        <span aria-hidden="true">{emoji.char}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}