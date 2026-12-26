"use client";

import React from "react";
import Link from "next/link";
import { CheckOutlined, PlusOutlined } from "@ant-design/icons";

import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { useLocale } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { cn } from "@/lib/utils";

export type FeelingTag = {
  pkey: string;
  name: string;
  count: number;
  mine: boolean;
};

export type FeelingSuggestion = {
  pkey?: string;
  name: string;
};

type EntityFeelingBarProps = {
  averageRating: number | null;
  ratingCount: number;
  myStars: number;
  ratingSaving?: boolean;
  ratingSavedFlash?: boolean;
  tags: FeelingTag[];
  suggestions: FeelingSuggestion[];
  tagsSaving?: boolean;
  communityTagsLabel: string;
  noTagsText: string;
  isSignedIn: boolean;
  loginHref: string;
  onRate?: (stars: number) => void | Promise<void>;
  onToggleTag?: (tagName: string) => void | Promise<void>;
  onAddTag?: (tagName: string) => void | Promise<void>;
};

const MAX_TAG_LENGTH = 20;

export function EntityFeelingBar({
  averageRating,
  ratingCount,
  myStars,
  ratingSaving = false,
  ratingSavedFlash = false,
  tags,
  suggestions,
  tagsSaving = false,
  communityTagsLabel,
  noTagsText,
  isSignedIn,
  loginHref,
  onRate,
  onToggleTag,
  onAddTag,
}: EntityFeelingBarProps) {
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [customTag, setCustomTag] = React.useState("");
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const avgStars =
    typeof averageRating === "number" && Number.isFinite(averageRating)
      ? averageRating / 2
      : 0;

  React.useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    inputRef.current?.focus();

    const handlePointerDown = (event: MouseEvent) => {
      if (!popoverRef.current?.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setPickerOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen]);

  const myTagSet = React.useMemo(
    () =>
      new Set(
        tags.filter((tag) => tag.mine).map((tag) => tag.name.trim().toLowerCase()),
      ),
    [tags],
  );

  const filteredSuggestions = React.useMemo(() => {
    const query = customTag.trim().toLowerCase();
    const seen = new Set<string>();
    return suggestions
      .filter((item) => {
        const key = item.name.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return query ? key.includes(query) : true;
      })
      .slice(0, 12);
  }, [customTag, suggestions]);

  const submitCustomTag = () => {
    const trimmed = customTag.trim().slice(0, MAX_TAG_LENGTH);
    if (!trimmed || !onAddTag) {
      return;
    }
    setCustomTag("");
    setPickerOpen(false);
    void onAddTag(trimmed);
  };

  return (
    <section
      data-component="EntityFeelingBar"
      className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/75 p-4 sm:p-5"
    >
      {/* Top row: Community pulse + Your rating */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {ui.communityRating}
            </span>
            {ratingCount > 0 ? (
              <div className="flex items-center gap-2.5">
                <span className="sm-numeral text-xl font-bold leading-none text-[var(--sm-text)]">
                  {avgStars.toFixed(1)}
                </span>
                <MouseRatingDisplay
                  value={avgStars}
                  count={0}
                  className="text-[var(--sm-text-muted)]"
                />
                <span className="sm-numeral text-xs font-medium text-[var(--sm-text-muted)]">
                  {ui.ratingsCount(ratingCount)}
                </span>
              </div>
            ) : (
              <span className="text-sm text-[var(--sm-text-muted)]">
                {ui.noRatings}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--sm-border-subtle)] pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {ui.yourRating}
              </span>
              {myStars > 0 ? (
                <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-link)]">
                  {myStars.toFixed(1)} / 5
                </span>
              ) : null}
              {ratingSavedFlash ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sm-link)]"
                >
                  <CheckOutlined aria-hidden="true" className="text-[10px]" />
                  {ui.saved}
                </span>
              ) : null}
            </div>

            {isSignedIn ? (
              <MouseRatingInput
                value={myStars}
                disabled={ratingSaving}
                onChange={(nextStars) => {
                  void onRate?.(nextStars);
                }}
                className="[&_img]:h-7"
              />
            ) : (
              <Link
                href={loginHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:text-[var(--sm-link-hover)] hover:underline"
              >
                {ui.signInToRate}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Bottom row: Interactive Feeling / Experience Tags */}
      <div className="mt-4 border-t border-[var(--sm-border-subtle)] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {communityTagsLabel}
          </span>

          {tags.map((tag) => (
            <button
              key={tag.pkey || tag.name}
              type="button"
              aria-pressed={tag.mine}
              disabled={tagsSaving}
              onClick={() => void onToggleTag?.(tag.name)}
              className={cn(
                "sm-numeral inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-3 py-1 text-xs font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
                tag.mine
                  ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)] shadow-2xs"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
              )}
            >
              {tag.mine ? (
                <CheckOutlined aria-hidden="true" className="text-[10px]" />
              ) : null}
              <span className="font-sans">{tag.name}</span>
              {tag.count > 0 ? (
                <span
                  className={cn(
                    "rounded-[var(--sm-radius-pill)] px-1.5 py-0.25 text-[11px] font-semibold",
                    tag.mine
                      ? "bg-[var(--sm-brand-500)]/15 text-[var(--sm-link)]"
                      : "bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
                  )}
                >
                  {tag.count}
                </span>
              ) : null}
            </button>
          ))}

          {tags.length === 0 ? (
            <span className="text-xs text-[var(--sm-text-muted)]">{noTagsText}</span>
          ) : null}

          {isSignedIn && onAddTag ? (
            <div ref={popoverRef} className="relative inline-flex items-center">
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={pickerOpen}
                aria-haspopup="dialog"
                disabled={tagsSaving}
                onClick={() => setPickerOpen((open) => !open)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-pill)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
                  pickerOpen && "border-solid border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)]",
                )}
              >
                <PlusOutlined aria-hidden="true" className="text-[10px]" />
                <span>{ui.addTag}</span>
              </button>

              {pickerOpen ? (
                <div
                  role="dialog"
                  aria-label={ui.addTag}
                  data-testid="feeling-tag-popover"
                  className="animate-in fade-in-0 zoom-in-95 absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2.5rem)] origin-top-left rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-3 shadow-[var(--sm-shadow-hover)] duration-150"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={inputRef}
                      type="text"
                      value={customTag}
                      maxLength={MAX_TAG_LENGTH}
                      onChange={(event) => setCustomTag(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          if (event.nativeEvent.isComposing || event.keyCode === 229) {
                            return;
                          }
                          submitCustomTag();
                        }
                      }}
                      placeholder={ui.addTagPlaceholder}
                      aria-label={ui.addTagPlaceholder}
                      className="min-w-0 flex-1 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--sm-text)] outline-none transition focus:border-[var(--sm-brand-500)]"
                    />
                    <button
                      type="button"
                      disabled={!customTag.trim() || tagsSaving}
                      onClick={submitCustomTag}
                      className="sm-btn-primary inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {ui.addTagButton}
                    </button>
                  </div>

                  {filteredSuggestions.length > 0 ? (
                    <div className="mt-2.5">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                        {ui.popularTags}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {filteredSuggestions.map((suggestion) => {
                          const selected = myTagSet.has(
                            suggestion.name.trim().toLowerCase(),
                          );
                          return (
                            <button
                              key={suggestion.pkey ?? suggestion.name}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                setPickerOpen(false);
                                setCustomTag("");
                                void onToggleTag?.(suggestion.name);
                              }}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-xs font-medium transition active:scale-95",
                                selected
                                  ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]"
                                  : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                              )}
                            >
                              {selected ? (
                                <CheckOutlined aria-hidden="true" className="text-[9px]" />
                              ) : null}
                              <span>{suggestion.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
