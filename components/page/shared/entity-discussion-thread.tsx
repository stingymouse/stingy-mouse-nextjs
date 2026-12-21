"use client";

import React from "react";
import { Avatar, Button, Dropdown, Empty, Pagination, Select } from "antd";
import { SmileOutlined } from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import {
  REACTION_PALETTE,
  resolveEntryReactions,
  type ReactionChip,
} from "@/components/page/shared/discussion-reactions";
import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import {
  MarkdownContent,
  MarkdownEditorPreview,
} from "@/components/page/shared/markdown-content";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { useLocale } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { EntityRecord } from "@/lib/stingy-mouse-api";

export type EntityDiscussionUser = {
  name?: string | null;
  email?: string | null;
  icon?: string | null;
};

export type EntityDiscussionEntry = {
  id: string;
  pkey: string;
  kind: "comment" | "review";
  timestamp?: string | null;
  content?: string | null;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
  reactions?: ReactionChip[];
  user?: EntityDiscussionUser | null;
};

export type EntityDiscussionExperienceOption = {
  pkey?: string;
  name?: string | null;
};

type EntityDiscussionThreadProps = {
  topExperiences: EntityRecord[];
  experienceFallback: (index: number) => string;
  discussionFeed: EntityDiscussionEntry[];
  loading: boolean;
  loadingText: string;
  noTagsText: string;
  noFeedText: string;
  fallbackUserText: string;
  communityTagsLabel: string;
  reactingIds?: Record<string, boolean>;
  onReact?: (entry: EntityDiscussionEntry, emoji: string) => void | Promise<void>;
  pageSize?: number;
};

type EntityDiscussionComposerProps = {
  title: string;
  description: string;
  rating: number;
  onRatingChange: (value: number) => void;
  onRatingCommit?: (value: number) => void | Promise<void>;
  selectedExperienceNames: string[];
  onExperienceChange: (values: string[]) => void;
  onExperienceCommit?: (values: string[]) => void | Promise<void>;
  experienceOptions: EntityDiscussionExperienceOption[];
  textValue: string;
  onTextChange: (value: string) => void;
  textPlaceholder: string;
  /** Hard cap on the composer textarea (backend UGC limits). */
  textMaxLength?: number;
  helperText: string;
  ratingLabel?: string;
  experienceLabel?: string;
  submitting?: boolean;
  onSubmit: () => void;
  submitLabel?: string;
};

type EntityDiscussionSignInPrompt = {
  bodyText: string;
  href: string;
  ctaLabel: string;
};

type EntityDiscussionSectionProps = EntityDiscussionThreadProps & {
  composer?: EntityDiscussionComposerProps | null;
  signInPrompt?: EntityDiscussionSignInPrompt | null;
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readExperienceCount(entry: EntityRecord) {
  const countValue = entry._count;

  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue && "experience_id" in countValue) {
    return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
  }

  return 0;
}

function formatDateTime(value: string | null | undefined, locale: SupportedLocale) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getUserLabel(user: EntityDiscussionUser | null | undefined, fallbackUserText: string) {
  if (!user) {
    return fallbackUserText;
  }

  if (typeof user.name === "string" && user.name.trim()) {
    return user.name.trim();
  }

  if (typeof user.email === "string" && user.email.trim()) {
    return user.email.trim();
  }

  return fallbackUserText;
}

function getUserInitial(user: EntityDiscussionUser | null | undefined, fallbackUserText: string) {
  return getUserLabel(user, fallbackUserText).charAt(0).toUpperCase();
}

function EntityDiscussionThread({
  topExperiences,
  experienceFallback,
  discussionFeed,
  loading,
  loadingText,
  noTagsText,
  noFeedText,
  fallbackUserText,
  communityTagsLabel,
  reactingIds,
  onReact,
  pageSize = 10,
}: EntityDiscussionThreadProps) {
  const { locale } = useLocale();
  const [discussionPage, setDiscussionPage] = React.useState(1);

  const totalDiscussionPages = Math.max(1, Math.ceil(discussionFeed.length / pageSize));
  const effectiveDiscussionPage = Math.min(discussionPage, totalDiscussionPages);
  const paginatedDiscussionFeed = discussionFeed.slice(
    (effectiveDiscussionPage - 1) * pageSize,
    effectiveDiscussionPage * pageSize,
  );

  return (
    <div data-component="EntityDiscussionThread" className="space-y-6">
      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
            {communityTagsLabel}
          </p>
          {topExperiences.length > 0 ? (
            <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-muted)] ring-1 ring-inset ring-[var(--sm-border-subtle)]">
              {topExperiences.length}
            </span>
          ) : null}
        </div>

        {topExperiences.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {topExperiences.map((entry, index) => {
              const label =
                typeof entry.name === "string" ? entry.name : experienceFallback(index);
              const count = readExperienceCount(entry);

              return (
                <span
                  key={`${label}-${index}`}
                  className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1 text-xs font-semibold text-[var(--sm-text-secondary)] shadow-2xs"
                >
                  {count ? `${label} (${count})` : label}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="mt-2.5 text-sm leading-6 text-[var(--sm-text-muted)]">
            {noTagsText}
          </p>
        )}
      </div>

      <div className="space-y-3">
        {loading ? (
          <div role="status" className="space-y-3">
            <p className="text-xs font-medium text-[var(--sm-text-muted)]">
              {loadingText}
            </p>
            {[0, 1].map((placeholder) => (
              <div
                key={placeholder}
                aria-hidden="true"
                className="animate-pulse rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-[var(--sm-border)]" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-28 rounded bg-[var(--sm-border)]" />
                    <div className="h-2.5 w-20 rounded bg-[var(--sm-border-subtle)]" />
                  </div>
                </div>
                <div className="mt-4 space-y-2 pl-12">
                  <div className="h-3 w-4/5 rounded bg-[var(--sm-border)]" />
                  <div className="h-3 w-3/5 rounded bg-[var(--sm-border-subtle)]" />
                </div>
              </div>
            ))}
          </div>
        ) : discussionFeed.length > 0 ? (
          <>
            {paginatedDiscussionFeed.map((entry) => {
              const formattedDate = formatDateTime(entry.timestamp, locale);

              return (
                <article
                  key={entry.id}
                  className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 transition hover:border-[var(--sm-border-strong)] sm:p-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="shrink-0 pt-0.5">
                      <Avatar
                        src={entry.user?.icon ?? undefined}
                        className="!bg-[var(--sm-surface-tint)] !font-semibold !text-[var(--sm-link)] ring-2 ring-[var(--sm-border-subtle)]"
                      >
                        {getUserInitial(entry.user, fallbackUserText)}
                      </Avatar>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="m-0 text-sm font-semibold text-[var(--sm-text)]">
                            {getUserLabel(entry.user, fallbackUserText)}
                          </p>
                          {entry.kind === "review" ? (
                            <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--sm-link)]">
                              Review
                            </span>
                          ) : null}
                        </div>
                        {formattedDate ? (
                          <time className="text-xs font-medium text-[var(--sm-text-muted)]">
                            {formattedDate}
                          </time>
                        ) : null}
                      </div>

                      <MarkdownContent
                        content={entry.content ?? ""}
                        className="mt-3 text-sm leading-relaxed text-[var(--sm-text-secondary)]"
                      />

                      {onReact ? (
                        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--sm-border-subtle)] pt-3">
                          {resolveEntryReactions(entry).map((reaction) => (
                            <button
                              key={reaction.emoji}
                              type="button"
                              aria-label={`React with ${reaction.emoji} (${reaction.count})`}
                              aria-pressed={Boolean(reaction.mine)}
                              disabled={Boolean(reactingIds?.[entry.pkey])}
                              onClick={() => {
                                void onReact(entry, reaction.emoji);
                              }}
                              className={[
                                "sm-numeral inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
                                reaction.mine
                                  ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                                  : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                              ].join(" ")}
                            >
                              <span aria-hidden="true">{reaction.emoji}</span>
                              <span>{reaction.count}</span>
                            </button>
                          ))}
                          {/* The picker always sits rightmost: saved chips render
                              to its left, and clicking an existing chip above
                              adds "me too" on that emoji. */}
                          <Dropdown
                            trigger={["click"]}
                            placement="topLeft"
                            menu={{
                              // REACTION_PALETTE already lists the popular row
                              // first, then the extended palette.
                              items: REACTION_PALETTE.map((emoji) => ({
                                key: emoji,
                                label: emoji,
                              })),
                              onClick: ({ key }) => {
                                void onReact(entry, key);
                              },
                            }}
                          >
                            <button
                              type="button"
                              aria-label="Add reaction"
                              disabled={Boolean(reactingIds?.[entry.pkey])}
                              className="inline-flex cursor-pointer items-center justify-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1 text-xs text-[var(--sm-text-muted)] transition hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <SmileOutlined aria-hidden="true" />
                            </button>
                          </Dropdown>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
            {discussionFeed.length > pageSize ? (
              <div className="flex justify-end pt-2">
                <Pagination
                  current={effectiveDiscussionPage}
                  pageSize={pageSize}
                  total={discussionFeed.length}
                  onChange={setDiscussionPage}
                  showSizeChanger={false}
                />
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-8">
            <Empty description={noFeedText} />
          </div>
        )}
      </div>
    </div>
  );
}

function EntityDiscussionComposer({
  title,
  description,
  rating,
  onRatingChange,
  onRatingCommit,
  selectedExperienceNames,
  onExperienceChange,
  onExperienceCommit,
  experienceOptions,
  textValue,
  onTextChange,
  textPlaceholder,
  textMaxLength,
  helperText,
  ratingLabel,
  experienceLabel,
  submitting = false,
  onSubmit,
  submitLabel,
}: EntityDiscussionComposerProps) {
  const { locale } = useLocale();
  const entityDetail = getEntityDetailMessages(locale);

  const activeRatingLabel = ratingLabel || entityDetail.reviewComposer.ratingLabel;
  const activeExperienceLabel = experienceLabel || entityDetail.reviewComposer.experienceLabel;
  const activeSubmitLabel = submitLabel || entityDetail.reviewComposer.submitLabel;

  return (
    <div
      data-component="EntityDiscussionComposer"
      className="overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]"
    >
      <div className="border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-5 py-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
          {title}
        </p>
        <p className="mt-1 text-sm leading-6 text-[var(--sm-text-secondary)]">
          {description}
        </p>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <div className="space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {activeRatingLabel}
            </p>
            <MouseRatingInput
              value={rating}
              disabled={submitting}
              onChange={(value) => {
                onRatingChange(value);
                void onRatingCommit?.(value);
              }}
            />
          </div>

          <div className="min-w-0 space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {activeExperienceLabel}
            </p>
            <Select
              mode="tags"
              value={selectedExperienceNames}
              onChange={(values) => {
                onExperienceChange(values);
                void onExperienceCommit?.(values);
              }}
              placeholder={entityDetail.reviewComposer.experiencePlaceholder}
              aria-label={entityDetail.reviewComposer.experiencePlaceholder}
              className="w-full"
              disabled={submitting}
              options={experienceOptions
                .filter(
                  (entry): entry is EntityDiscussionExperienceOption & { name: string } =>
                    typeof entry.name === "string" && entry.name.trim().length > 0,
                )
                .map((entry) => ({
                  value: entry.name.trim(),
                  label: entry.name.trim(),
                }))}
              tokenSeparators={[","]}
            />
          </div>
        </div>

        <MarkdownEditorPreview
          preview={textValue}
          previewLabel={null}
          editor={
            <EmojiTextArea
              rows={5}
              value={textValue}
              onValueChange={onTextChange}
              placeholder={textPlaceholder}
              aria-label={textPlaceholder}
              maxLength={textMaxLength}
              showCount={textMaxLength !== undefined}
              className="[&_textarea]:!rounded-[var(--sm-radius-md)]"
            />
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-5 py-3.5">
        <p className="text-xs leading-5 text-[var(--sm-text-muted)]">{helperText}</p>
        <Button type="primary" loading={submitting} onClick={onSubmit}>
          {activeSubmitLabel}
        </Button>
      </div>
    </div>
  );
}

export function EntityDiscussionSection({
  composer,
  signInPrompt,
  ...threadProps
}: EntityDiscussionSectionProps) {
  return (
    <div data-component="EntityDiscussionSection" className="space-y-6">
      <EntityDiscussionThread {...threadProps} />

      {signInPrompt ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-6 sm:flex-row sm:items-center">
          <p className="text-sm leading-6 text-[var(--sm-text-secondary)]">
            {signInPrompt.bodyText}
          </p>
          <div className="shrink-0">
            <AppButtonLink href={signInPrompt.href} type="primary">
              {signInPrompt.ctaLabel}
            </AppButtonLink>
          </div>
        </div>
      ) : composer ? (
        <EntityDiscussionComposer {...composer} />
      ) : null}
    </div>
  );
}
