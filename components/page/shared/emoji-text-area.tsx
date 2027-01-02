"use client";

import * as React from "react";
import { LinkOutlined, SmileOutlined } from "@ant-design/icons";
import { Input } from "antd";

import { useDismissiblePopover } from "@/components/page/shared/use-dismissible-popover";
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

type SelectionEdit = {
  next: string;
  selectionStart: number;
  selectionEnd: number;
};

/**
 * Wrap the selection in markers (or toggle them off when it already sits
 * inside/adjacent to the same markers). With no selection, the markers are
 * inserted and the caret lands between them.
 */
function applyWrapFormat(
  value: string,
  start: number,
  end: number,
  marker: string,
): SelectionEdit {
  const selected = value.slice(start, end);

  if (
    selected.length >= marker.length * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker)
  ) {
    const inner = selected.slice(marker.length, selected.length - marker.length);
    return {
      next: value.slice(0, start) + inner + value.slice(end),
      selectionStart: start,
      selectionEnd: start + inner.length,
    };
  }

  if (
    selected.length > 0 &&
    start >= marker.length &&
    value.slice(start - marker.length, start) === marker &&
    value.slice(end, end + marker.length) === marker
  ) {
    return {
      next:
        value.slice(0, start - marker.length) +
        selected +
        value.slice(end + marker.length),
      selectionStart: start - marker.length,
      selectionEnd: start - marker.length + selected.length,
    };
  }

  if (selected.length > 0) {
    return {
      next: value.slice(0, start) + marker + selected + marker + value.slice(end),
      selectionStart: start + marker.length,
      selectionEnd: start + marker.length + selected.length,
    };
  }

  return {
    next: value.slice(0, start) + marker + marker + value.slice(end),
    selectionStart: start + marker.length,
    selectionEnd: start + marker.length,
  };
}

/**
 * Toggle a line prefix (headings, lists, quotes) across every touched line.
 * Empty lines are left untouched; if all meaningful lines already carry the
 * prefix, it is removed instead.
 */
function applyLinePrefix(
  value: string,
  start: number,
  end: number,
  prefix: string,
): SelectionEdit {
  const lineStart = value.lastIndexOf("\n", Math.max(start - 1, 0)) + 1;
  const newlineAfterEnd = value.indexOf("\n", end);
  const lineEnd = newlineAfterEnd === -1 ? value.length : newlineAfterEnd;
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const meaningful = lines.filter((line) => line.trim().length > 0);
  const allPrefixed =
    meaningful.length > 0 && meaningful.every((line) => line.startsWith(prefix));

  const nextBlock = lines
    .map((line) => {
      if (line.trim().length === 0) {
        return line;
      }
      if (allPrefixed) {
        return line.startsWith(prefix) ? line.slice(prefix.length) : line;
      }
      return line.startsWith(prefix) ? line : prefix + line;
    })
    .join("\n");

  return {
    next: value.slice(0, lineStart) + nextBlock + value.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart + nextBlock.length,
  };
}

/**
 * Turn the selection into a Markdown link, leaving the caret on the URL slot
 * (or inside the label slot when nothing is selected).
 */
function applyLinkFormat(value: string, start: number, end: number): SelectionEdit {
  const selected = value.slice(start, end);
  const next = `${value.slice(0, start)}[${selected}](${value.slice(end)})`;
  const caret = selected.length > 0 ? start + selected.length + 3 : start + 1;
  return { next, selectionStart: caret, selectionEnd: caret };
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
      className="absolute right-0 top-full z-30 mt-2 w-72 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-3 shadow-[0_18px_45px_rgba(15,23,42,0.12)]"
    >
      <input
        type="text"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={messages.search}
        aria-label={messages.search}
        className="mb-2 w-full rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-1.5 text-sm text-[var(--sm-text)] outline-none focus:border-[var(--sm-brand-500)] focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40"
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
  const common = getCommonMessages(locale);
  const messages = common.emoji;
  const formatting = common.formatting;
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const pendingSelectionRef = React.useRef<{ start: number; end: number } | null>(null);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const currentValue = value ?? "";
  const textareaDisabled = Boolean(rest.disabled || rest.readOnly);

  const closePicker = React.useCallback(() => setPickerOpen(false), []);
  useDismissiblePopover({
    open: pickerOpen,
    onClose: closePicker,
    containerRef: wrapperRef,
    closeOnEscape: false,
  });

  React.useEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending) {
      return;
    }

    const textarea = wrapperRef.current?.querySelector("textarea") ?? null;
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(pending.start, pending.end);
    }
    pendingSelectionRef.current = null;
  }, [value]);

  const emitNext = (next: string) => {
    onValueChange?.(next);
    if (!onValueChange) {
      onChange?.(makeSyntheticChangeEvent(next));
    }
  };

  const applyEdit = (edit: SelectionEdit) => {
    pendingSelectionRef.current = {
      start: edit.selectionStart,
      end: edit.selectionEnd,
    };
    emitNext(edit.next);
  };

  const toolbarActions: Array<{
    key: string;
    label: string;
    glyph: React.ReactNode;
    glyphClassName?: string;
    run: (start: number, end: number) => SelectionEdit;
  }> = [
    { key: "bold", label: formatting.bold, glyph: "B", glyphClassName: "font-bold", run: (start, end) => applyWrapFormat(currentValue, start, end, "**") },
    { key: "italic", label: formatting.italic, glyph: "I", glyphClassName: "font-serif italic", run: (start, end) => applyWrapFormat(currentValue, start, end, "*") },
    { key: "strikethrough", label: formatting.strikethrough, glyph: "S", glyphClassName: "line-through", run: (start, end) => applyWrapFormat(currentValue, start, end, "~~") },
    { key: "heading1", label: formatting.heading1, glyph: "H1", run: (start, end) => applyLinePrefix(currentValue, start, end, "# ") },
    { key: "heading2", label: formatting.heading2, glyph: "H2", run: (start, end) => applyLinePrefix(currentValue, start, end, "## ") },
    { key: "bulletList", label: formatting.bulletList, glyph: "•", run: (start, end) => applyLinePrefix(currentValue, start, end, "- ") },
    { key: "numberedList", label: formatting.numberedList, glyph: "1.", run: (start, end) => applyLinePrefix(currentValue, start, end, "1. ") },
    { key: "quote", label: formatting.quote, glyph: "”", run: (start, end) => applyLinePrefix(currentValue, start, end, "> ") },
    { key: "link", label: formatting.link, glyph: <LinkOutlined aria-hidden="true" />, run: (start, end) => applyLinkFormat(currentValue, start, end) },
  ];

  const handleToolbarAction = (run: (start: number, end: number) => SelectionEdit) => {
    const textarea = wrapperRef.current?.querySelector("textarea") ?? null;
    const start = textarea?.selectionStart ?? currentValue.length;
    const end = textarea?.selectionEnd ?? currentValue.length;
    applyEdit(run(start, end));
  };

  const handlePick = (char: string) => {
    const textarea = wrapperRef.current?.querySelector("textarea") ?? null;
    const start = textarea?.selectionStart ?? currentValue.length;
    const end = textarea?.selectionEnd ?? currentValue.length;
    const next = `${currentValue.slice(0, start)}${char}${currentValue.slice(end)}`;

    pendingSelectionRef.current = {
      start: start + char.length,
      end: start + char.length,
    };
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

  const hasQuickPicks = Boolean(
    !textareaDisabled && quickPickChars && quickPickChars.length > 0,
  );
  const hasError =
    rest.status === "error" ||
    rest["aria-invalid"] === true ||
    rest["aria-invalid"] === "true";

  return (
    <div
      ref={wrapperRef}
      data-rich-text-editor="true"
      className={cn(
        "rounded-[var(--sm-radius-md)] border bg-[var(--sm-surface)] transition-colors",
        hasError
          ? "border-[var(--sm-accent-coral)] focus-within:border-[var(--sm-accent-coral)] focus-within:ring-2 focus-within:ring-[var(--sm-accent-coral)]/15"
          : "border-[var(--sm-border)] hover:border-[var(--sm-border-strong)] focus-within:border-[var(--sm-brand-500)] focus-within:ring-2 focus-within:ring-[var(--sm-brand-500)]/15 [.ant-form-item-has-error_&]:border-[var(--sm-accent-coral)]",
        textareaDisabled && "bg-[var(--sm-surface-subtle)] opacity-75",
      )}
    >
      {!textareaDisabled ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[var(--sm-radius-md)] border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/75 px-2 py-1.5">
          <div
            role="group"
            aria-label={formatting.toolbar}
            className="flex flex-wrap items-center gap-0.5"
          >
            {toolbarActions.map((action) => (
              <button
                key={action.key}
                type="button"
                title={action.label}
                aria-label={action.label}
                // Keep focus (and the selection) in the textarea when a toolbar
                // button is clicked.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleToolbarAction(action.run)}
                className={cn(
                  "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] border border-transparent px-1.5 text-xs text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)] sm:h-7 sm:min-w-7",
                  action.glyphClassName,
                )}
              >
                <span aria-hidden="true">{action.glyph}</span>
              </button>
            ))}
          </div>
          <div className="relative flex items-center">
            <button
              type="button"
              title={messages.open}
              aria-label={messages.open}
              aria-expanded={pickerOpen}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setPickerOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] border border-transparent text-sm text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)] sm:h-7 sm:w-7"
            >
              <SmileOutlined aria-hidden="true" />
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
      ) : null}
      <Input.TextArea
        {...rest}
        variant="borderless"
        className={cn(
          "!border-0 !bg-transparent !px-3 !py-2.5 !shadow-none focus:!shadow-none",
          rest.className,
        )}
        value={value}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.target.value);
        }}
        onBlur={handleBlur}
      />
      {hasQuickPicks && quickPickChars ? (
        <div className="flex flex-wrap items-center gap-1 rounded-b-[var(--sm-radius-md)] border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/45 px-2.5 py-1.5">
          {quickPickChars.map((char) => (
            <button
              key={char}
              type="button"
              title={char}
              aria-label={messages.open}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handlePick(char)}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] border border-transparent text-base transition hover:border-[var(--sm-border)] hover:bg-[var(--sm-surface)]"
            >
              <span aria-hidden="true">{char}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}