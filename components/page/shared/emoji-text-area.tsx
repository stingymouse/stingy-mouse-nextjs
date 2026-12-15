"use client";

import * as React from "react";
import { Input } from "antd";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { expandEmojiShortcodes, searchEmojis } from "@/lib/emoji";
import { cn } from "@/lib/utils";

type TextAreaProps = React.ComponentProps<typeof Input.TextArea>;

type Props = Omit<TextAreaProps, "value" | "onChange" | "onBlur"> & {
  value?: string;
  onChange?: TextAreaProps["onChange"];
  onValueChange?: (next: string) => void;
  onBlur?: TextAreaProps["onBlur"];
  quickPickChars?: string[];
};

function makeSyntheticChangeEvent(value: string) {
  return {
    target: { value },
    currentTarget: { value },
  } as unknown as React.ChangeEvent<HTMLTextAreaElement>;
}

function EmojiPickerPanel({
  query,
  onQueryChange,
  onPick,
}: {
  query: string;
  onQueryChange: (next: string) => void;
  onPick: (char: string) => void;
}) {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).emoji;
  const categories = searchEmojis(query);

  return (
    <div
      role="dialog"
      aria-label={messages.open}
      className="absolute bottom-full left-0 z-30 mb-2 w-72 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-3 shadow-[0_18px_45px_rgba(15,23,42,0.12)]"
    >
      <input
        type="text"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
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
                    onClick={() => onPick(emoji.char)}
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
  );
}

export function EmojiTextArea({
  value,
  onChange,
  onValueChange,
  onBlur,
  quickPickChars,
  ...rest
}: Props) {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).emoji;
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const pendingSelectionRef = React.useRef<number | null>(null);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const currentValue = value ?? "";

  React.useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [pickerOpen]);

  React.useEffect(() => {
    if (pendingSelectionRef.current === null) {
      return;
    }

    const textarea = wrapperRef.current?.querySelector("textarea") ?? null;
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(
        pendingSelectionRef.current,
        pendingSelectionRef.current,
      );
    }
    pendingSelectionRef.current = null;
  }, [value]);

  const emitNext = (next: string) => {
    onValueChange?.(next);
    if (!onValueChange) {
      onChange?.(makeSyntheticChangeEvent(next));
    }
  };

  const handlePick = (char: string) => {
    const textarea = wrapperRef.current?.querySelector("textarea") ?? null;
    const start = textarea?.selectionStart ?? currentValue.length;
    const end = textarea?.selectionEnd ?? currentValue.length;
    const next = `${currentValue.slice(0, start)}${char}${currentValue.slice(end)}`;

    pendingSelectionRef.current = start + char.length;
    setPickerOpen(false);
    setQuery("");
    emitNext(next);
  };

  const handleBlur = (event: React.FocusEvent<HTMLTextAreaElement>) => {
    const expanded = expandEmojiShortcodes(currentValue);
    if (expanded !== currentValue) {
      emitNext(expanded);
    }
    onBlur?.(event);
  };

  return (
    <div ref={wrapperRef} className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2">
        <Input.TextArea
          {...rest}
          value={value}
          onChange={(event) => {
            onChange?.(event);
            onValueChange?.(event.target.value);
          }}
          onBlur={handleBlur}
        />
        <div className="relative">
          <button
            type="button"
            aria-label={messages.open}
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-sm transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)]"
          >
            <span aria-hidden="true">😀</span>
          </button>
          {pickerOpen ? (
            <EmojiPickerPanel
              query={query}
              onQueryChange={setQuery}
              onPick={handlePick}
            />
          ) : null}
        </div>
      </div>
      {quickPickChars && quickPickChars.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {quickPickChars.map((char) => (
            <button
              key={char}
              type="button"
              title={char}
              aria-label={messages.open}
              onClick={() => handlePick(char)}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] border border-transparent text-base transition hover:border-[var(--sm-border)] hover:bg-[var(--sm-surface-subtle)]"
            >
              <span aria-hidden="true">{char}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}