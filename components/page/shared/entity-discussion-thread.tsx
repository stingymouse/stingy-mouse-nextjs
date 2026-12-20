"use client";

import React from "react";
import { Avatar, Button, Empty, Pagination, Select } from "antd";
import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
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
  onReact?: (entry: EntityDiscussionEntry, requestedMood: 1 | 2) => void | Promise<void>;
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
      <div className="border border-[#daf3f3] bg-[linear-gradient(180deg,#fbffff,#f2fbfb)] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
          {communityTagsLabel}
        </p>
        {topExperiences.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {topExperiences.map((entry, index) => {
              const label =
                typeof entry.name === "string" ? entry.name : experienceFallback(index);
              const count = readExperienceCount(entry);

              return (
                <span
                  key={`${label}-${index}`}
                  className="rounded-full border border-[#cdeff0] bg-[#fbffff] px-3 py-1.5 text-sm font-medium text-[#315e65]"
                >
                  {label} {count ? `(${count})` : ""}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-[#467078]">{noTagsText}</p>
        )}
      </div>

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-[#609197]">{loadingText}</p>
        ) : discussionFeed.length > 0 ? (
          <>
            {paginatedDiscussionFeed.map((entry) => (
              <div
                key={entry.id}
                className="border border-[#ddf3f3] bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-4"
              >
                <div className="flex items-start gap-3">
                  <Avatar src={entry.user?.icon ?? undefined}>
                    {getUserInitial(entry.user, fallbackUserText)}
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="m-0 text-sm font-semibold text-[#0a3940]">
                        {getUserLabel(entry.user, fallbackUserText)}
                      </p>
                      {formatDateTime(entry.timestamp, locale) ? (
                        <p className="m-0 text-xs uppercase tracking-[0.16em] text-[#7ca8ad]">
                          {formatDateTime(entry.timestamp, locale)}
                        </p>
                      ) : null}
                    </div>

                    <MarkdownContent
                      content={entry.content ?? ""}
                      className="mt-3 text-sm text-[#40686f]"
                    />

                    {onReact ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          aria-label={`Like (${entry.likes ?? 0})`}
                          aria-pressed={Boolean(entry.liking)}
                          disabled={Boolean(reactingIds?.[entry.pkey])}
                          onClick={() => {
                            void onReact(entry, 1);
                          }}
                          className={[
                            "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-60",
                            entry.liking
                              ? "text-[#008f95]"
                              : "text-[#78a6ab] hover:text-[#315e65]",
                          ].join(" ")}
                        >
                          <span aria-hidden="true">👍🏻</span>
                          <span>{entry.likes ?? 0}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Dislike (${entry.dislikes ?? 0})`}
                          aria-pressed={Boolean(entry.disliking)}
                          disabled={Boolean(reactingIds?.[entry.pkey])}
                          onClick={() => {
                            void onReact(entry, 2);
                          }}
                          className={[
                            "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-60",
                            entry.disliking
                              ? "text-[#b45353]"
                              : "text-[#78a6ab] hover:text-[#315e65]",
                          ].join(" ")}
                        >
                          <span aria-hidden="true">👎🏻</span>
                          <span>{entry.dislikes ?? 0}</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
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
          <Empty description={noFeedText} />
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
      className="border border-[#d8f2f2] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-4"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
        {title}
      </p>
      <p className="mt-2 text-sm leading-6 text-[#40686f]">{description}</p>
      <div className="mb-4 mt-4 grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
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
        <div className="min-w-0 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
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
      <div className="mt-4">
        <MarkdownEditorPreview
          preview={textValue}
          previewLabel={null}
          editor={(
            <EmojiTextArea
              rows={5}
              value={textValue}
              onValueChange={onTextChange}
              placeholder={textPlaceholder}
              maxLength={textMaxLength}
              showCount={textMaxLength !== undefined}
              className="[&_textarea]:!rounded-[var(--sm-radius-md)]"
            />
          )}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#609197]">{helperText}</p>
        <Button
          type="primary"
          loading={submitting}
          onClick={onSubmit}
        >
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
    <div
      data-component="EntityDiscussionSection"
      className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_20px_50px_rgba(0,179,179,0.08)]"
    >
      <EntityDiscussionThread {...threadProps} />

      {signInPrompt ? (
        <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#cdeff0] bg-[#f4fcfc] px-5 py-8 text-sm leading-7 text-[#467078]">
          {signInPrompt.bodyText}
          <div className="mt-4">
            <AppButtonLink
              href={signInPrompt.href}
              type="primary"
              className="!border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#008f95] hover:!bg-[#008f95]"
            >
              {signInPrompt.ctaLabel}
            </AppButtonLink>
          </div>
        </div>
      ) : composer ? (
        <div className="mt-6">
          <EntityDiscussionComposer {...composer} />
        </div>
      ) : null}
    </div>
  );
}
