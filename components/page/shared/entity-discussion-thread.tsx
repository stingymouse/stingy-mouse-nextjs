"use client";

import React from "react";
import Link from "next/link";
import { Avatar, Button, Empty, Pagination } from "antd";
import {
  CommentOutlined,
  DeleteOutlined,
  EditOutlined,
  MessageOutlined,
  SendOutlined,
  StarOutlined,
} from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import {
  formatExactDateTime,
  formatRelativeTime,
  resolveEntryReactions,
  type ReactionChip,
} from "@/components/page/shared/discussion-reactions";
import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import {
  EntityFeelingBar,
  type FeelingSuggestion,
  type FeelingTag,
} from "@/components/page/shared/entity-feeling-bar";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { getMouseIconPath } from "@/components/page/shared/mouse-rating-display";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { ReactionPickerPopover } from "@/components/page/shared/reaction-picker-popover";
import { useLocale } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { cn } from "@/lib/utils";

export type DiscussionSortMode = "newest" | "top" | "oldest";
export type DiscussionFilterMode = "all" | "reviews" | "comments";
export type ComposerMode = "comment" | "review";

export type EntityDiscussionUser = {
  pkey?: string | null;
  name?: string | null;
  email?: string | null;
  icon?: string | null;
};

export type EntityDiscussionReply = {
  pkey: string;
  kind: "comment";
  content: string;
  created_at?: string | null;
  updated_at?: string | null;
  reply_to?: string | null;
  replyToAuthor?: { pkey?: string; name?: string | null } | null;
  edited?: boolean;
  user?: EntityDiscussionUser | null;
  reactions?: ReactionChip[];
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
};

export type EntityDiscussionEntry = {
  id: string;
  pkey: string;
  kind: "comment" | "review";
  timestamp?: string | null;
  content?: string | null;
  rating?: number | null;
  edited?: boolean;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
  reactions?: ReactionChip[];
  user?: EntityDiscussionUser | null;
  replies?: EntityDiscussionReply[];
  replyCount?: number;
};

export type EntityDiscussionExperienceOption = {
  pkey?: string;
  name?: string | null;
};

type EntityDiscussionComposerProps = {
  currentUser?: EntityDiscussionUser | null;
  fallbackUserText: string;
  mode: ComposerMode;
  onModeChange: (mode: ComposerMode) => void;
  rating: number;
  onRatingChange: (value: number) => void;
  textValue: string;
  onTextChange: (value: string) => void;
  commentMaxLength: number;
  reviewMaxLength: number;
  submitting?: boolean;
  onSubmit: () => void | Promise<void>;
};

type EntityDiscussionSignInPrompt = {
  bodyText: string;
  href: string;
  ctaLabel: string;
};

type EntityDiscussionFeelingBarProps = {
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

type EntityDiscussionSectionProps = {
  feelingBar: EntityDiscussionFeelingBarProps;
  composer?: EntityDiscussionComposerProps | null;
  signInPrompt?: EntityDiscussionSignInPrompt | null;
  discussionFeed: EntityDiscussionEntry[];
  loading: boolean;
  loadingText: string;
  noFeedText: string;
  fallbackUserText: string;
  currentUserId?: string | null;
  canModerate?: boolean;
  filter: DiscussionFilterMode;
  onFilterChange: (next: DiscussionFilterMode) => void;
  sort: DiscussionSortMode;
  onSortChange: (next: DiscussionSortMode) => void;
  counts: {
    all: number;
    reviews: number;
    comments: number;
  };
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  reactingIds?: Record<string, boolean>;
  onReact?: (
    target: { pkey: string; kind: "comment" | "review"; parentPkey?: string },
    emoji: string,
  ) => void | Promise<void>;
  onReply?: (parentCommentPkey: string, content: string) => Promise<boolean>;
  onEditComment?: (commentPkey: string, content: string) => Promise<boolean>;
  onDeleteComment?: (commentPkey: string) => Promise<boolean>;
};

const VISIBLE_REPLIES_COLLAPSED = 3;

function getUserLabel(
  user: EntityDiscussionUser | null | undefined,
  fallbackUserText: string,
) {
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

function getUserInitial(
  user: EntityDiscussionUser | null | undefined,
  fallbackUserText: string,
) {
  return getUserLabel(user, fallbackUserText).charAt(0).toUpperCase();
}

function isImeConfirmKey(event: React.KeyboardEvent): boolean {
  return Boolean(event.nativeEvent.isComposing || event.keyCode === 229);
}

function AuthorName({
  user,
  fallbackUserText,
}: {
  user: EntityDiscussionUser | null | undefined;
  fallbackUserText: string;
}) {
  const label = getUserLabel(user, fallbackUserText);
  if (user?.pkey) {
    return (
      <Link
        href={`/user/${encodeURIComponent(user.pkey)}`}
        className="text-sm font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)] hover:underline"
      >
        {label}
      </Link>
    );
  }
  return <span className="text-sm font-semibold text-[var(--sm-text)]">{label}</span>;
}

function ReviewScoreBadge({
  rating,
  badgeLabel,
}: {
  rating: number | null | undefined;
  badgeLabel: string;
}) {
  const stars =
    typeof rating === "number" && Number.isFinite(rating) && rating > 0
      ? rating / 2
      : null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-link)]">
      {stars !== null ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getMouseIconPath(stars, Math.min(4, Math.max(0, Math.floor(stars - 0.1))))}
            alt=""
            aria-hidden="true"
            className="h-3.5 w-auto"
          />
          <span className="sm-numeral font-bold">{stars.toFixed(1)}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
        </>
      ) : null}
      <span className="uppercase tracking-[0.08em] text-[10px]">{badgeLabel}</span>
    </span>
  );
}

function ReactionBar({
  reactions,
  disabled,
  addReactionLabel,
  onSelect,
  compact = false,
}: {
  reactions: ReactionChip[];
  disabled?: boolean;
  addReactionLabel: string;
  onSelect: (emoji: string) => void | Promise<void>;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji}
          type="button"
          aria-label={`React with ${reaction.emoji} (${reaction.count})`}
          aria-pressed={Boolean(reaction.mine)}
          disabled={disabled}
          onClick={() => void onSelect(reaction.emoji)}
          className={cn(
            "sm-numeral inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-pill)] border font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-55",
            compact ? "h-6 px-2 text-[11px]" : "h-7 px-2.5 text-xs",
            reaction.mine
              ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
              : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)] hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
          )}
        >
          <span aria-hidden="true" className="leading-none">
            {reaction.emoji}
          </span>
          <span>{reaction.count}</span>
        </button>
      ))}
      <ReactionPickerPopover
        activeReactions={reactions}
        disabled={disabled}
        label={addReactionLabel}
        onSelect={onSelect}
        compact={compact}
      />
    </div>
  );
}

function InlineCommentEditor({
  initialValue,
  maxLength,
  placeholder,
  submitLabel,
  cancelLabel,
  shortcutHint,
  autoFocus = true,
  onSubmit,
  onCancel,
}: {
  initialValue?: string;
  maxLength: number;
  placeholder: string;
  submitLabel: string;
  cancelLabel: string;
  shortcutHint: string;
  autoFocus?: boolean;
  onSubmit: (value: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [value, setValue] = React.useState(initialValue ?? "");
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async () => {
    const trimmed = value.trim();
    if (!trimmed || saving) {
      return;
    }
    setSaving(true);
    try {
      const ok = await onSubmit(trimmed);
      if (ok) {
        setValue("");
        onCancel();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <EmojiTextArea
        autoFocus={autoFocus}
        rows={2}
        value={value}
        onValueChange={setValue}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={maxLength}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            if (isImeConfirmKey(event)) return;
            void handleSubmit();
          } else if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        className="[&_textarea]:[field-sizing:content] [&_textarea]:min-h-[3.75rem] [&_textarea]:max-h-48"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 text-[11px] text-[var(--sm-text-muted)]">
          <span>{shortcutHint}</span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span className="sm-numeral">
            {value.length.toLocaleString()} / {maxLength.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="small" onClick={onCancel} disabled={saving}>
            {cancelLabel}
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<SendOutlined />}
            loading={saving}
            disabled={!value.trim()}
            onClick={() => void handleSubmit()}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function EntityDiscussionComposer({
  currentUser,
  fallbackUserText,
  mode,
  onModeChange,
  rating,
  onRatingChange,
  textValue,
  onTextChange,
  commentMaxLength,
  reviewMaxLength,
  submitting = false,
  onSubmit,
}: EntityDiscussionComposerProps) {
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const [expanded, setExpanded] = React.useState(false);
  const [previewMode, setPreviewMode] = React.useState(false);

  const isExpanded = expanded || mode === "review" || textValue.trim().length > 0;
  const maxLength = mode === "review" ? reviewMaxLength : commentMaxLength;
  const placeholder = mode === "review" ? ui.reviewPlaceholder : ui.commentPlaceholder;
  const submitLabel = mode === "review" ? ui.saveReview : ui.postComment;

  return (
    <div
      data-component="EntityDiscussionComposer"
      className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 shadow-2xs transition focus-within:border-[var(--sm-border-strong)] sm:p-5"
    >
      <div className="flex items-start gap-3">
        <Avatar
          size={36}
          src={currentUser?.icon ?? undefined}
          className="hidden shrink-0 !bg-[var(--sm-surface-tint)] !font-semibold !text-[var(--sm-link)] ring-1 ring-[var(--sm-border)] sm:inline-flex"
        >
          {getUserInitial(currentUser, fallbackUserText)}
        </Avatar>

        <div className="min-w-0 flex-1 space-y-3">
          {/* Top mode bar: Comment vs Review + Write / Preview tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Contribution type"
              className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={mode === "comment"}
                onClick={() => {
                  onModeChange("comment");
                  setExpanded(true);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-3 py-1 text-xs font-semibold transition",
                  mode === "comment"
                    ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-2xs"
                    : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                )}
              >
                <CommentOutlined aria-hidden="true" />
                <span>{ui.commentTab}</span>
              </button>
              <button
                type="button"
                aria-pressed={mode === "review"}
                onClick={() => {
                  onModeChange("review");
                  setExpanded(true);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-3 py-1 text-xs font-semibold transition",
                  mode === "review"
                    ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-2xs"
                    : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                )}
              >
                <StarOutlined aria-hidden="true" />
                <span>{ui.reviewTab}</span>
              </button>
            </div>

            {isExpanded ? (
              <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-0.5 text-[11px] font-semibold transition",
                    !previewMode
                      ? "bg-[var(--sm-surface)] text-[var(--sm-text)] shadow-2xs"
                      : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                  )}
                >
                  {ui.writeTab}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(true)}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-0.5 text-[11px] font-semibold transition",
                    previewMode
                      ? "bg-[var(--sm-surface)] text-[var(--sm-text)] shadow-2xs"
                      : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                  )}
                >
                  {ui.previewTab}
                </button>
              </div>
            ) : null}
          </div>

          {mode === "review" ? (
            <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/70 px-3 py-2">
              <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                {ui.yourRating}
              </span>
              <MouseRatingInput
                value={rating}
                disabled={submitting}
                onChange={onRatingChange}
                className="[&_img]:h-6"
              />
              {rating > 0 ? (
                <span className="sm-numeral text-xs font-semibold text-[var(--sm-link)]">
                  {rating.toFixed(1)} / 5
                </span>
              ) : null}
            </div>
          ) : null}

          {!isExpanded ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="flex w-full cursor-text items-center justify-between rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/65 px-3.5 py-2.5 text-left text-sm text-[var(--sm-text-muted)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)]"
            >
              <span>{placeholder}</span>
            </button>
          ) : previewMode ? (
            <div className="min-h-[6.5rem] rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/60 p-3.5 text-sm text-[var(--sm-text-secondary)]">
              {textValue.trim() ? (
                <MarkdownContent content={textValue} />
              ) : (
                <p className="m-0 text-xs text-[var(--sm-text-muted)]">
                  {ui.previewEmpty}
                </p>
              )}
            </div>
          ) : (
            <EmojiTextArea
              rows={3}
              value={textValue}
              onValueChange={onTextChange}
              placeholder={placeholder}
              aria-label={placeholder}
              maxLength={maxLength}
              disabled={submitting}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  if (isImeConfirmKey(event)) return;
                  void onSubmit();
                }
              }}
              className="[&_textarea]:[field-sizing:content] [&_textarea]:min-h-[5rem] [&_textarea]:max-h-64"
            />
          )}

          {isExpanded ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2 text-[11px] text-[var(--sm-text-muted)]">
                <span>{ui.shortcutHint}</span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="sm-numeral">
                  {textValue.length.toLocaleString()} / {maxLength.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {mode === "comment" && !textValue.trim() ? (
                  <Button
                    size="small"
                    type="text"
                    onClick={() => {
                      setExpanded(false);
                      setPreviewMode(false);
                    }}
                  >
                    {ui.cancelAction}
                  </Button>
                ) : null}
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  loading={submitting}
                  onClick={() => void onSubmit()}
                >
                  {submitLabel}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DiscussionReplyRow({
  reply,
  rootPkey,
  fallbackUserText,
  currentUserId,
  canModerate,
  reactingIds,
  onReact,
  onOpenReply,
  onEditComment,
  onDeleteComment,
  commentMaxLength,
}: {
  reply: EntityDiscussionReply;
  rootPkey: string;
  fallbackUserText: string;
  currentUserId?: string | null;
  canModerate?: boolean;
  reactingIds?: Record<string, boolean>;
  onReact?: EntityDiscussionSectionProps["onReact"];
  onOpenReply?: (targetPkey: string, targetAuthor: string) => void;
  onEditComment?: EntityDiscussionSectionProps["onEditComment"];
  onDeleteComment?: EntityDiscussionSectionProps["onDeleteComment"];
  commentMaxLength: number;
}) {
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const [editing, setEditing] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const authorLabel = getUserLabel(reply.user, fallbackUserText);
  const isOwner = Boolean(currentUserId && reply.user?.pkey === currentUserId);
  const canDelete = isOwner || Boolean(canModerate);
  const relativeTime = formatRelativeTime(reply.created_at, locale);
  const exactTime = formatExactDateTime(reply.created_at, locale);
  const reactions = resolveEntryReactions(reply);

  const handleConfirmDelete = async () => {
    if (!onDeleteComment || deleting) return;
    setDeleting(true);
    try {
      await onDeleteComment(reply.pkey);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <div
      data-component="DiscussionReplyRow"
      className="group rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]/55 px-3 py-2.5 transition hover:bg-[var(--sm-surface-subtle)]"
    >
      <div className="flex items-start gap-2.5">
        <Avatar
          size={28}
          src={reply.user?.icon ?? undefined}
          className="mt-0.5 shrink-0 !bg-[var(--sm-surface-tint)] !text-xs !font-semibold !text-[var(--sm-link)] ring-1 ring-[var(--sm-border)]"
        >
          {getUserInitial(reply.user, fallbackUserText)}
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <AuthorName user={reply.user} fallbackUserText={fallbackUserText} />
            {reply.replyToAuthor?.name ? (
              <span className="rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-1.5 py-0.25 text-[11px] font-medium text-[var(--sm-text-muted)] ring-1 ring-inset ring-[var(--sm-border-subtle)]">
                @{reply.replyToAuthor.name}
              </span>
            ) : null}
            {relativeTime ? (
              <time
                dateTime={reply.created_at ?? undefined}
                title={exactTime ?? undefined}
                className="text-xs text-[var(--sm-text-muted)]"
              >
                {relativeTime}
              </time>
            ) : null}
            {reply.edited ? (
              <span className="text-[11px] text-[var(--sm-text-muted)]">
                · {ui.edited}
              </span>
            ) : null}
          </div>

          {editing && onEditComment ? (
            <div className="mt-2">
              <InlineCommentEditor
                initialValue={reply.content}
                maxLength={commentMaxLength}
                placeholder={ui.commentPlaceholder}
                submitLabel={ui.saveAction}
                cancelLabel={ui.cancelAction}
                shortcutHint={ui.shortcutHint}
                onSubmit={(nextContent) => onEditComment(reply.pkey, nextContent)}
                onCancel={() => setEditing(false)}
              />
            </div>
          ) : (
            <MarkdownContent
              content={reply.content}
              className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--sm-text-secondary)]"
            />
          )}

          {!editing ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              {onReact ? (
                <ReactionBar
                  reactions={reactions}
                  disabled={Boolean(reactingIds?.[reply.pkey])}
                  addReactionLabel={ui.addReaction}
                  onSelect={(emoji) =>
                    onReact(
                      { pkey: reply.pkey, kind: "comment", parentPkey: rootPkey },
                      emoji,
                    )
                  }
                  compact
                />
              ) : (
                <div />
              )}

              <div className="flex items-center gap-1">
                {onOpenReply ? (
                  <button
                    type="button"
                    onClick={() => onOpenReply(reply.pkey, authorLabel)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-sm)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-muted)] transition hover:bg-[var(--sm-surface)] hover:text-[var(--sm-link)]"
                  >
                    <MessageOutlined aria-hidden="true" />
                    <span>{ui.replyAction}</span>
                  </button>
                ) : null}

                {isOwner && onEditComment ? (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-sm)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-muted)] transition hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]"
                  >
                    <EditOutlined aria-hidden="true" />
                    <span>{ui.editAction}</span>
                  </button>
                ) : null}

                {canDelete && onDeleteComment ? (
                  confirmingDelete ? (
                    <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-sm)] border border-[var(--sm-accent-coral)]/40 bg-[var(--sm-surface)] px-1.5 py-0.5 text-[11px]">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete()}
                        className="cursor-pointer font-semibold text-[var(--sm-accent-coral)] hover:underline disabled:opacity-50"
                      >
                        {ui.confirmDelete}
                      </button>
                      <span aria-hidden="true" className="text-[var(--sm-border-strong)]">
                        /
                      </span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="cursor-pointer font-medium text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]"
                      >
                        {ui.cancelAction}
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      aria-label={ui.deleteAction}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-sm)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-muted)] transition hover:bg-[var(--sm-surface)] hover:text-[var(--sm-accent-coral)]"
                    >
                      <DeleteOutlined aria-hidden="true" />
                      <span>{ui.deleteAction}</span>
                    </button>
                  )
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DiscussionEntryCard({
  entry,
  fallbackUserText,
  currentUserId,
  canModerate,
  reactingIds,
  onReact,
  onReply,
  onEditComment,
  onDeleteComment,
  commentMaxLength,
}: {
  entry: EntityDiscussionEntry;
  fallbackUserText: string;
  currentUserId?: string | null;
  canModerate?: boolean;
  reactingIds?: Record<string, boolean>;
  onReact?: EntityDiscussionSectionProps["onReact"];
  onReply?: EntityDiscussionSectionProps["onReply"];
  onEditComment?: EntityDiscussionSectionProps["onEditComment"];
  onDeleteComment?: EntityDiscussionSectionProps["onDeleteComment"];
  commentMaxLength: number;
}) {
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const [replyTarget, setReplyTarget] = React.useState<{
    pkey: string;
    author: string;
  } | null>(null);
  const [showAllReplies, setShowAllReplies] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const authorLabel = getUserLabel(entry.user, fallbackUserText);
  const isOwner = Boolean(currentUserId && entry.user?.pkey === currentUserId);
  const canDelete = entry.kind === "comment" && (isOwner || Boolean(canModerate));
  const canEdit = entry.kind === "comment" && isOwner;
  const relativeTime = formatRelativeTime(entry.timestamp, locale);
  const exactTime = formatExactDateTime(entry.timestamp, locale);
  const reactions = resolveEntryReactions(entry);
  const replies = entry.replies ?? [];
  const hiddenRepliesCount = Math.max(0, replies.length - VISIBLE_REPLIES_COLLAPSED);
  const visibleReplies =
    showAllReplies || hiddenRepliesCount === 0
      ? replies
      : replies.slice(0, VISIBLE_REPLIES_COLLAPSED);

  const handleConfirmDelete = async () => {
    if (!onDeleteComment || deleting) return;
    setDeleting(true);
    try {
      await onDeleteComment(entry.pkey);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <article
      data-component="DiscussionEntryCard"
      className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 transition hover:border-[var(--sm-border-strong)] sm:p-5"
    >
      <div className="flex items-start gap-3">
        <Avatar
          size={36}
          src={entry.user?.icon ?? undefined}
          className="mt-0.5 shrink-0 !bg-[var(--sm-surface-tint)] !font-semibold !text-[var(--sm-link)] ring-1 ring-[var(--sm-border)]"
        >
          {getUserInitial(entry.user, fallbackUserText)}
        </Avatar>

        <div className="min-w-0 flex-1">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <AuthorName user={entry.user} fallbackUserText={fallbackUserText} />
              {entry.kind === "review" ? (
                <ReviewScoreBadge
                  rating={entry.rating}
                  badgeLabel={ui.reviewBadge}
                />
              ) : null}
              {entry.edited ? (
                <span className="text-[11px] text-[var(--sm-text-muted)]">
                  · {ui.edited}
                </span>
              ) : null}
            </div>
            {relativeTime ? (
              <time
                dateTime={entry.timestamp ?? undefined}
                title={exactTime ?? undefined}
                className="text-xs font-medium text-[var(--sm-text-muted)]"
              >
                {relativeTime}
              </time>
            ) : null}
          </div>

          {/* Body or Inline Edit */}
          {editing && onEditComment ? (
            <div className="mt-3">
              <InlineCommentEditor
                initialValue={entry.content ?? ""}
                maxLength={commentMaxLength}
                placeholder={ui.commentPlaceholder}
                submitLabel={ui.saveAction}
                cancelLabel={ui.cancelAction}
                shortcutHint={ui.shortcutHint}
                onSubmit={(nextContent) => onEditComment(entry.pkey, nextContent)}
                onCancel={() => setEditing(false)}
              />
            </div>
          ) : (
            <MarkdownContent
              content={entry.content ?? ""}
              className="mt-2.5 text-sm leading-relaxed text-[var(--sm-text-secondary)]"
            />
          )}

          {/* Footer: Emoji Reactions + Reply / Edit / Delete */}
          {!editing ? (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sm-border-subtle)] pt-3">
              {onReact ? (
                <ReactionBar
                  reactions={reactions}
                  disabled={Boolean(reactingIds?.[entry.pkey])}
                  addReactionLabel={ui.addReaction}
                  onSelect={(emoji) =>
                    onReact({ pkey: entry.pkey, kind: entry.kind }, emoji)
                  }
                />
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-1">
                {entry.kind === "comment" && onReply ? (
                  <button
                    type="button"
                    onClick={() =>
                      setReplyTarget((current) =>
                        current?.pkey === entry.pkey
                          ? null
                          : { pkey: entry.pkey, author: authorLabel },
                      )
                    }
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                      replyTarget?.pkey === entry.pkey
                        ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                        : "text-[var(--sm-text-muted)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-link)]",
                    )}
                  >
                    <MessageOutlined aria-hidden="true" />
                    <span>{ui.replyAction}</span>
                    {replies.length > 0 ? (
                      <span className="sm-numeral text-[11px] opacity-80">
                        {replies.length}
                      </span>
                    ) : null}
                  </button>
                ) : null}

                {canEdit && onEditComment ? (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-sm)] px-2 py-1 text-xs font-semibold text-[var(--sm-text-muted)] transition hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
                  >
                    <EditOutlined aria-hidden="true" />
                    <span>{ui.editAction}</span>
                  </button>
                ) : null}

                {canDelete && onDeleteComment ? (
                  confirmingDelete ? (
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--sm-radius-sm)] border border-[var(--sm-accent-coral)]/40 bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete()}
                        className="cursor-pointer font-semibold text-[var(--sm-accent-coral)] hover:underline disabled:opacity-50"
                      >
                        {ui.confirmDelete}
                      </button>
                      <span aria-hidden="true" className="text-[var(--sm-border-strong)]">
                        /
                      </span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="cursor-pointer font-medium text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]"
                      >
                        {ui.cancelAction}
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      aria-label={ui.deleteAction}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--sm-radius-sm)] px-2 py-1 text-xs font-semibold text-[var(--sm-text-muted)] transition hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-accent-coral)]"
                    >
                      <DeleteOutlined aria-hidden="true" />
                      <span>{ui.deleteAction}</span>
                    </button>
                  )
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Threaded Replies */}
          {replies.length > 0 || replyTarget ? (
            <div className="mt-3 space-y-2.5 border-l-2 border-[var(--sm-border)] pl-3.5 sm:pl-4">
              {visibleReplies.map((reply) => (
                <DiscussionReplyRow
                  key={reply.pkey}
                  reply={reply}
                  rootPkey={entry.pkey}
                  fallbackUserText={fallbackUserText}
                  currentUserId={currentUserId}
                  canModerate={canModerate}
                  reactingIds={reactingIds}
                  onReact={onReact}
                  onOpenReply={
                    onReply
                      ? (targetPkey, targetAuthor) =>
                          setReplyTarget({ pkey: targetPkey, author: targetAuthor })
                      : undefined
                  }
                  onEditComment={onEditComment}
                  onDeleteComment={onDeleteComment}
                  commentMaxLength={commentMaxLength}
                />
              ))}

              {hiddenRepliesCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowAllReplies((current) => !current)}
                  className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] transition hover:text-[var(--sm-link-hover)] hover:underline"
                >
                  {showAllReplies
                    ? ui.hideReplies
                    : ui.showMoreReplies(hiddenRepliesCount)}
                </button>
              ) : null}

              {replyTarget && onReply ? (
                <div
                  data-testid={`reply-composer-${entry.pkey}`}
                  className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/50 p-3"
                >
                  <p className="mb-2 text-[11px] font-semibold text-[var(--sm-link)]">
                    {ui.replyingTo(replyTarget.author)}
                  </p>
                  <InlineCommentEditor
                    maxLength={commentMaxLength}
                    placeholder={ui.replyPlaceholder(replyTarget.author)}
                    submitLabel={ui.postReply}
                    cancelLabel={ui.cancelAction}
                    shortcutHint={ui.shortcutHint}
                    onSubmit={async (content) => {
                      const ok = await onReply(replyTarget.pkey, content);
                      if (ok) {
                        setShowAllReplies(true);
                      }
                      return ok;
                    }}
                    onCancel={() => setReplyTarget(null)}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function EntityDiscussionSection({
  feelingBar,
  composer,
  signInPrompt,
  discussionFeed,
  loading,
  loadingText,
  noFeedText,
  fallbackUserText,
  currentUserId,
  canModerate = false,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  counts,
  page,
  pageSize,
  total,
  onPageChange,
  reactingIds,
  onReact,
  onReply,
  onEditComment,
  onDeleteComment,
}: EntityDiscussionSectionProps) {
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const commentMaxLength = composer?.commentMaxLength ?? 5000;

  const filterTabs: Array<{ key: DiscussionFilterMode; label: string; count: number }> = [
    { key: "all", label: ui.filterAll, count: counts.all },
    { key: "reviews", label: ui.filterReviews, count: counts.reviews },
    { key: "comments", label: ui.filterComments, count: counts.comments },
  ];

  const sortOptions: Array<{ key: DiscussionSortMode; label: string }> = [
    { key: "newest", label: ui.sortNewest },
    { key: "top", label: ui.sortTop },
    { key: "oldest", label: ui.sortOldest },
  ];

  return (
    <div data-component="EntityDiscussionSection" className="space-y-5">
      {/* 1. Community Pulse & Express Your Feeling */}
      <EntityFeelingBar {...feelingBar} />

      {/* 2. Top Inline Composer or Compact Sign-In Bar */}
      {signInPrompt ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)]/60 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
          <p className="m-0 text-sm text-[var(--sm-text-secondary)]">
            {signInPrompt.bodyText}
          </p>
          <div className="shrink-0">
            <AppButtonLink href={signInPrompt.href} type="primary" size="middle">
              {signInPrompt.ctaLabel}
            </AppButtonLink>
          </div>
        </div>
      ) : composer ? (
        <EntityDiscussionComposer {...composer} />
      ) : null}

      {/* 3. Filter & Sort Controls + Threaded Feed */}
      <div data-component="EntityDiscussionThread" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-3">
          <div
            role="group"
            aria-label="Filter discussion"
            className="inline-flex flex-wrap items-center gap-1"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange(tab.key)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] px-3 py-1 text-xs font-semibold transition",
                    active
                      ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border-strong)]"
                      : "text-[var(--sm-text-muted)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="sm-numeral text-[11px] opacity-80">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Sort discussion"
            className="inline-flex items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
          >
            {sortOptions.map((option) => {
              const active = sort === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSortChange(option.key)}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                    active
                      ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-2xs"
                      : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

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
            <div className="space-y-3">
              {discussionFeed.map((entry) => (
                <DiscussionEntryCard
                  key={entry.id}
                  entry={entry}
                  fallbackUserText={fallbackUserText}
                  currentUserId={currentUserId}
                  canModerate={canModerate}
                  reactingIds={reactingIds}
                  onReact={onReact}
                  onReply={onReply}
                  onEditComment={onEditComment}
                  onDeleteComment={onDeleteComment}
                  commentMaxLength={commentMaxLength}
                />
              ))}
            </div>

            {total > pageSize ? (
              <div className="flex justify-end pt-2">
                <Pagination
                  current={page}
                  pageSize={pageSize}
                  total={total}
                  onChange={onPageChange}
                  showSizeChanger={false}
                />
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/60 px-5 py-8">
            <Empty description={noFeedText} />
          </div>
        )}
      </div>
    </div>
  );
}
