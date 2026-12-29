"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { Table, Tag, Tooltip, Avatar, Input, Button, Popconfirm, Select } from "antd";
import { CheckOutlined, CloseOutlined, InfoCircleOutlined } from "@ant-design/icons";

import { EntityImage } from "@/components/page/shared/entity-image";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { asRecord } from "@/lib/entity-management";
import {
  getRequestTypeLabel,
  getRequestTypeTagColor,
  normalizeRequestType,
  resolveRequestStatus,
} from "@/lib/request-types";
import {
  EntityKind,
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ActivityRecord = Record<string, unknown>;

type MessageThread = {
  pkey: string;
  name?: string | null;
  icon?: string | null;
  lastMessageAt?: string | null;
  preview?: string | null;
  unreadCount?: number;
};

type MessageRecord = {
  pkey: string;
  content?: string;
  timestamp?: string;
  sender_id?: string;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  type?: string;
  status?: string | null;
  completed?: boolean;
  reviewer_comment?: string | null;
  display_title?: string;
};

type ModeratedEntityKind = "news" | "item" | "brand" | "site" | "event";

type UnpublishedEntityRow = {
  key: string;
  kind: ModeratedEntityKind;
  entity: EntityRecord;
};

type PermissionOption = {
  pkey: string;
  name: string | null;
  type: string | null;
};

type AdminUserRecord = {
  pkey: string;
  email?: string | null;
  name?: string | null;
  Permission?: Record<string, unknown> | null;
};

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readBooleanLike(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return value === true || value === 1 || value === "1";
}

function resolveActivityEntity(record: Record<string, unknown> | null) {
  const entity = asRecord(record?.Entity);
  return (
    asRecord(entity?.Discussion) ??
    asRecord(entity?.News) ??
    asRecord(entity?.Item) ??
    asRecord(entity?.Brand) ??
    asRecord(entity?.Site)
  );
}

function resolveActivityEntityTarget(record: Record<string, unknown> | null): {
  kind: EntityKind;
  entity: EntityRecord;
} | null {
  const entity = asRecord(record?.Entity);
  const discussion = asRecord(entity?.Discussion);
  if (discussion) {
    return { kind: "news", entity: discussion };
  }

  const news = asRecord(entity?.News);
  if (news) {
    return { kind: "news", entity: news };
  }

  const item = asRecord(entity?.Item);
  if (item) {
    return { kind: "item", entity: item };
  }

  const brand = asRecord(entity?.Brand);
  if (brand) {
    return { kind: "brand", entity: brand };
  }

  const site = asRecord(entity?.Site);
  if (site) {
    return { kind: "site", entity: site };
  }

  return null;
}

function resolveDetailHref(kind: EntityKind, entity: EntityRecord) {
  const entityId = resolveEntityId(entity, "");
  if (!entityId) {
    return null;
  }

  const basePath =
    kind === "news"
      ? "/news-detail"
      : kind === "item"
        ? "/item-detail"
        : kind === "brand"
          ? "/brand-detail"
          : "/site-detail";

  return `${basePath}/${encodeURIComponent(entityId)}`;
}

function resolveActivityHref(activity: ActivityRecord) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    const watch = asRecord(activity.User_watch);
    const target = resolveActivityEntityTarget(watch);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "p") {
    const notification = asRecord(activity.User_price_notification);
    const item = asRecord(notification?.Item);
    const itemId = item ? resolveEntityId(item, "") : "";
    return itemId ? `/home?item=${encodeURIComponent(itemId)}` : null;
  }

  if (entityType === "l") {
    const reaction = asRecord(activity.User_reaction);
    const moodActivity =
      (reaction?.Activity ? reaction : null) ??
      asRecord(activity.User_mood_foreign_activity);
    if (moodActivity) {
      const nestedActivity = asRecord(moodActivity.Activity);
      const nestedComment = asRecord(nestedActivity?.User_comment);
      const nestedRating = asRecord(nestedActivity?.User_rating);
      const target =
        resolveActivityEntityTarget(nestedComment) ?? resolveActivityEntityTarget(nestedRating);
      return target ? resolveDetailHref(target.kind, target.entity) : null;
    }

    const moodEntity =
      (reaction?.Entity ? reaction : null) ??
      asRecord(activity.User_mood_foreign_entity);
    const target = resolveActivityEntityTarget(moodEntity);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "m") {
    const userMessage = asRecord(activity.User_message);
    const receiver = asRecord(userMessage?.User_UserToUser_message_receiver_id);
    const receiverId = readString(receiver, "pkey");
    return receiverId ? `/user/${encodeURIComponent(receiverId)}` : null;
  }

  if (entityType === "q") {
    return "/user-panel/request";
  }

  if (entityType === "r") {
    const rating = asRecord(activity.User_rating);
    const target = resolveActivityEntityTarget(rating);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "c") {
    const comment = asRecord(activity.User_comment);
    const target = resolveActivityEntityTarget(comment);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "e") {
    const experience = asRecord(activity.User_entity_experience);
    const target = resolveActivityEntityTarget(experience);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "v") {
    const vote = asRecord(activity.User_vote_expire);
    const news = asRecord(asRecord(vote?.Entity)?.News);
    return news ? resolveDetailHref("news", news) : null;
  }

  return null;
}

function describeActivity(
  activity: ActivityRecord,
  messages: ReturnType<typeof getCommonMessages>["settings"]["activities"],
) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    const watch = asRecord(activity.User_watch);
    const entity = asRecord(watch?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    const watchedItem = asRecord(entity?.Item);
    if (watchedItem) {
      return messages.startedWatchingItem.replace(
        "{entity}",
        resolveEntityTitle(watchedItem, "item"),
      );
    }
    return item
      ? messages.startedWatching.replace("{entity}", resolveEntityTitle(item, "entity"))
      : messages.startedWatchingEntity;
  }

  if (entityType === "p") {
    const notification = asRecord(activity.User_price_notification);
    const item = asRecord(notification?.Item);
    return item
      ? messages.updatedPriceAlert.replace("{item}", resolveEntityTitle(item, "item"))
      : messages.updatedPriceAlertGeneric;
  }

  if (entityType === "l") {
    const reaction = asRecord(activity.User_reaction);
    const moodActivity =
      (reaction?.Activity ? reaction : null) ??
      asRecord(activity.User_mood_foreign_activity);
    const moodEntity =
      (reaction && !reaction.Activity ? reaction : null) ??
      asRecord(activity.User_mood_foreign_entity);

    if (moodActivity) {
      const nestedActivity = asRecord(moodActivity.Activity);
      const nestedComment = asRecord(nestedActivity?.User_comment);
      const nestedRating = asRecord(nestedActivity?.User_rating);
      const relatedEntity =
        resolveActivityEntity(nestedComment) ?? resolveActivityEntity(nestedRating);
      const moodPositive = readBooleanLike(moodActivity, "mood");

      if (nestedComment) {
        return relatedEntity
          ? (moodPositive ? messages.likedCommentOn : messages.dislikedCommentOn).replace(
              "{entity}",
              resolveEntityTitle(relatedEntity, "entity"),
            )
          : moodPositive
            ? messages.likedComment
            : messages.dislikedComment;
      }

      if (nestedRating) {
        const hasReview = typeof nestedRating.review === "string";
        if (hasReview) {
          return relatedEntity
            ? (moodPositive ? messages.likedReviewOn : messages.dislikedReviewOn).replace(
                "{entity}",
                resolveEntityTitle(relatedEntity, "entity"),
              )
            : moodPositive
              ? messages.likedReview
              : messages.dislikedReview;
        }

        return relatedEntity
          ? (moodPositive ? messages.likedRatingOn : messages.dislikedRatingOn).replace(
              "{entity}",
              resolveEntityTitle(relatedEntity, "entity"),
            )
          : moodPositive
            ? messages.likedRating
            : messages.dislikedRating;
      }
    }

    if (moodEntity) {
      const targetEntity = resolveActivityEntity(moodEntity);
      const moodPositive = readBooleanLike(moodEntity, "mood");

      return targetEntity
        ? (moodPositive ? messages.likedEntity : messages.unlikedEntity).replace(
            "{entity}",
            resolveEntityTitle(targetEntity, "entity"),
          )
        : moodPositive
          ? messages.likedAnEntity
          : messages.unlikedAnEntity;
    }
  }

  if (entityType === "m") {
    const userMessage = asRecord(activity.User_message);
    const receiver = asRecord(userMessage?.User_UserToUser_message_receiver_id);
    return receiver
      ? messages.messaged.replace(
          "{user}",
          readString(receiver, "name") ?? messages.anotherUser,
        )
      : messages.sentMessage;
  }

  if (entityType === "q") {
    const request = asRecord(activity.User_request);
    return request
      ? messages.submittedRequest.replace(
          "{type}",
          readString(request, "type") ?? messages.catalog,
        )
      : messages.submittedRequestGeneric;
  }

  if (entityType === "r") {
    const rating = asRecord(activity.User_rating);
    const entity = asRecord(rating?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    return item
      ? messages.rated.replace("{entity}", resolveEntityTitle(item, "entity"))
      : messages.postedRating;
  }

  if (entityType === "c") {
    return messages.leftComment;
  }

  if (entityType === "e") {
    const experience = asRecord(activity.User_entity_experience);
    const exp = asRecord(experience?.Experience);
    return exp
      ? messages.addedExperienceTag.replace(
          "{name}",
          readString(exp, "name") ?? messages.experience,
        )
      : messages.updatedExperienceTags;
  }

  if (entityType === "v") {
    return messages.votedExpired;
  }

  return messages.activityRecorded;
}

function getActivityTypeKey(activity: ActivityRecord) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") return "watch";
  if (entityType === "p") return "priceAlert";
  if (entityType === "l") return "reaction";
  if (entityType === "m") return "message";
  if (entityType === "q") return "request";
  if (entityType === "r") return "rating";
  if (entityType === "c") return "comment";
  if (entityType === "e") return "experience";
  if (entityType === "v") return "vote";
  return "other";
}

function getActivityRowKey(record: ActivityRecord) {
  const directKey =
    (typeof record.pkey === "string" && record.pkey) ||
    (typeof record.id === "string" && record.id) ||
    (typeof record.uuid === "string" && record.uuid);

  if (directKey) {
    return directKey;
  }

  const timestamp =
    (typeof record.timestamp === "string" && record.timestamp) ||
    (typeof record.created_at === "string" && record.created_at) ||
    "unknown-time";
  const type =
    (typeof record.type === "string" && record.type) ||
    (typeof record.activity_type === "string" && record.activity_type) ||
    "activity";
  const target =
    (typeof record.entity_id === "string" && record.entity_id) ||
    (typeof record.target_id === "string" && record.target_id) ||
    "unknown-target";

  return `${type}-${target}-${timestamp}`;
}

function CompactEntityListRowContent({
  image,
  title,
  date,
  emptyImageLabel,
  trailing,
}: {
  image: string | null;
  title: string;
  date: string | null;
  emptyImageLabel: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
        <EntityImage
          src={image}
          alt={title}
          width={40}
          height={40}
          className="h-full w-full object-cover"
          unoptimized
          fallback={
            <span className="px-0.5 text-center text-[9px] font-semibold uppercase text-[var(--sm-text-muted)]">
              {emptyImageLabel}
            </span>
          }
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-sm font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
          {title}
        </p>
        {date ? (
          <p className="sm-numeral mt-0.5 mb-0 text-[11px] text-[var(--sm-text-muted)]">
            {date}
          </p>
        ) : null}
      </div>
      {trailing}
    </div>
  );
}

function CompactEntityGridCardContent({
  image,
  title,
  date,
  emptyImageLabel,
  priceBadge,
}: {
  image: string | null;
  title: string;
  date: string | null;
  emptyImageLabel: string;
  priceBadge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-2">
        <EntityImage
          src={image}
          alt={title}
          width={96}
          height={96}
          className="h-full w-full object-contain"
          unoptimized
          fallback={
            <span className="px-1 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {emptyImageLabel}
            </span>
          }
        />
      </div>
      <div className="min-w-0">
        <h3 className="m-0 line-clamp-2 text-xs font-semibold leading-4 text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
          {title}
        </h3>
        {priceBadge || date ? (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
            {priceBadge}
            {date ? (
              <span className="sm-numeral truncate text-[10px] text-[var(--sm-text-muted)]">
                {date}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function EmptyWatchListBox({ description }: { description: string }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-6">
      <AppEmpty description={description} />
    </div>
  );
}

export function SettingsEntityListPanel({
  kind,
  items,
  locale,
  settingsMessages,
  formatDate,
  onUnlike,
  layout = "grid",
}: {
  kind: "news" | "item" | "brand" | "site";
  items: EntityRecord[];
  locale: SupportedLocale;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
  onUnlike?: (id: string) => void;
  layout?: "grid" | "list";
}) {
  if (items.length === 0) {
    return <EmptyWatchListBox description={settingsMessages.watchList.empty} />;
  }

  const detailBase =
    kind === "news"
      ? "/news-detail"
      : kind === "item"
        ? "/item-detail"
        : kind === "brand"
          ? "/brand-detail"
          : "/site-detail";

  if (layout === "list") {
    return (
      <ul className="m-0 list-none divide-y divide-[var(--sm-border-subtle)] overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0">
        {items.map((item, index) => {
          const id = resolveEntityId(item, `${kind}-${index + 1}`);
          const image = resolveEntityImage(item);
          const title = resolveEntityTitle(item, `${kind} ${index + 1}`);
          const date = formatDate(resolveEntityDate(item), locale);
          const itemHref = kind === "item" ? `/home?item=${encodeURIComponent(id)}` : undefined;

          return (
            <li
              key={id}
              className="group flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 transition hover:bg-[var(--sm-surface)]"
            >
              <Link
                href={`${detailBase}/${encodeURIComponent(id)}`}
                className="flex min-w-0 flex-1 items-center no-underline"
              >
                <CompactEntityListRowContent
                  image={image}
                  title={title}
                  date={date}
                  emptyImageLabel={settingsMessages.watchList.noImage}
                />
              </Link>

              <div className="flex shrink-0 items-center gap-2">
                {kind === "news" && typeof item.price === "number" ? (
                  <span className="sm-numeral inline-flex rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                    ${item.price}
                  </span>
                ) : null}
                {kind === "news" && onUnlike ? (
                  <button
                    type="button"
                    onClick={() => onUnlike(id)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                  >
                    {settingsMessages.watchList.uninterest}
                  </button>
                ) : null}
                {kind === "item" && itemHref ? (
                  <>
                    <Link
                      href={itemHref}
                      className="inline-flex items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-text-secondary)] no-underline transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                    >
                      {settingsMessages.watchList.manage}
                    </Link>
                    <Link
                      href={itemHref}
                      className="inline-flex items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-text-secondary)] no-underline transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                    >
                      {settingsMessages.watchList.notification}
                    </Link>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item, index) => {
        const id = resolveEntityId(item, `${kind}-${index + 1}`);
        const image = resolveEntityImage(item);
        const title = resolveEntityTitle(item, `${kind} ${index + 1}`);
        const date = formatDate(resolveEntityDate(item), locale);
        const itemHref = kind === "item" ? `/home?item=${encodeURIComponent(id)}` : undefined;
        const priceBadge =
          kind === "news" && typeof item.price === "number" ? (
            <span className="sm-numeral inline-flex rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--sm-link)]">
              ${item.price}
            </span>
          ) : null;

        return (
          <div
            key={id}
            className="group flex flex-col justify-between rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
          >
            <Link href={`${detailBase}/${encodeURIComponent(id)}`} className="block no-underline">
              <CompactEntityGridCardContent
                image={image}
                title={title}
                date={date}
                emptyImageLabel={settingsMessages.watchList.noImage}
                priceBadge={priceBadge}
              />
            </Link>

            {kind === "news" && onUnlike ? (
              <div className="mt-2.5 border-t border-[var(--sm-border-subtle)] pt-2">
                <button
                  type="button"
                  onClick={() => onUnlike(id)}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                >
                  {settingsMessages.watchList.uninterest}
                </button>
              </div>
            ) : null}

            {kind === "item" && itemHref ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--sm-border-subtle)] pt-2">
                <Link
                  href={itemHref}
                  className="inline-flex flex-1 items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--sm-text-secondary)] no-underline transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                >
                  {settingsMessages.watchList.manage}
                </Link>
                <Link
                  href={itemHref}
                  className="inline-flex flex-1 items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--sm-text-secondary)] no-underline transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                >
                  {settingsMessages.watchList.notification}
                </Link>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function SettingsWatchItemsPanel({
  items,
  locale,
  settingsMessages,
  formatDate,
  onSelectItem,
  layout = "grid",
}: {
  items: EntityRecord[];
  locale: SupportedLocale;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
  onSelectItem?: (item: EntityRecord) => void;
  layout?: "grid" | "list";
}) {
  if (items.length === 0) {
    return <EmptyWatchListBox description={settingsMessages.watchList.empty} />;
  }

  if (layout === "list") {
    return (
      <ul className="m-0 list-none divide-y divide-[var(--sm-border-subtle)] overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0">
        {items.map((item, index) => {
          const id = resolveEntityId(item, `item-${index + 1}`);
          const rowContent = (
            <CompactEntityListRowContent
              image={resolveEntityImage(item)}
              title={resolveEntityTitle(item, `item ${index + 1}`)}
              date={formatDate(resolveEntityDate(item), locale)}
              emptyImageLabel={settingsMessages.watchList.noImage}
              trailing={
                <span className="shrink-0 text-xs font-semibold text-[var(--sm-link)]">
                  {settingsMessages.watchList.manage} →
                </span>
              }
            />
          );

          return (
            <li
              key={id}
              className="group px-3.5 py-2.5 transition hover:bg-[var(--sm-surface)]"
            >
              {onSelectItem ? (
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="flex w-full cursor-pointer items-center border-0 bg-transparent p-0 text-left"
                >
                  {rowContent}
                </button>
              ) : (
                <Link href={`/home?item=${encodeURIComponent(id)}`} className="flex items-center no-underline">
                  {rowContent}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item, index) => {
        const id = resolveEntityId(item, `item-${index + 1}`);
        const cardContent = (
          <CompactEntityGridCardContent
            image={resolveEntityImage(item)}
            title={resolveEntityTitle(item, `item ${index + 1}`)}
            date={formatDate(resolveEntityDate(item), locale)}
            emptyImageLabel={settingsMessages.watchList.noImage}
          />
        );

        return (
          <div
            key={id}
            className="group rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
          >
            {onSelectItem ? (
              <button
                type="button"
                onClick={() => onSelectItem(item)}
                className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left"
              >
                {cardContent}
              </button>
            ) : (
              <Link href={`/home?item=${encodeURIComponent(id)}`} className="block no-underline">
                {cardContent}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SettingsPostedNewsTable({
  items,
  locale,
  formatDate,
}: {
  items: EntityRecord[];
  locale: SupportedLocale;
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
}) {
  function toTimestamp(record: EntityRecord) {
    const raw = readString(asRecord(record), "updated_at");
    if (!raw) {
      return Number.NEGATIVE_INFINITY;
    }

    const parsed = new Date(raw).getTime();
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
  }

  const postedCopy = getCommonMessages(locale).settings.postedTable;

  return (
    <Table<EntityRecord>
      rowKey={(record) => resolveEntityId(record, resolveEntityTitle(record, "posted-news"))}
      pagination={false}
      dataSource={items}
      locale={{ emptyText: <AppEmpty description={postedCopy.empty} /> }}
      columns={[
        {
          title: postedCopy.titleCol,
          key: "title",
          render: (_value, record) => {
            const id = resolveEntityId(record, "");
            const title = resolveEntityTitle(record, postedCopy.untitled);

            return (
              <div className="min-w-0">
                {id ? (
                  <Link
                    href={`/news-detail/${encodeURIComponent(id)}`}
                    className="block truncate text-sm font-medium leading-6 text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-primary)]"
                  >
                    {title}
                  </Link>
                ) : (
                  <p className="m-0 truncate text-sm font-medium leading-6 text-[var(--sm-text)]">
                    {title}
                  </p>
                )}
              </div>
            );
          },
        },
        {
          title: postedCopy.lastUpdatedCol,
          key: "updated_at",
          sorter: (a, b) => toTimestamp(a) - toTimestamp(b),
          defaultSortOrder: "descend",
          render: (_value, record) =>
            formatDate(readString(asRecord(record), "updated_at"), locale) ?? "N/A",
        },
        {
          title: postedCopy.publishedCol,
          key: "published",
          render: (_value, record) =>
            readBooleanLike(asRecord(record), "published") ? (
              <Tag color="green">{postedCopy.publishedTag}</Tag>
            ) : (
              <Tag>{postedCopy.unpublishedTag}</Tag>
            ),
        },
      ]}
    />
  );
}

export function SettingsStatsPanel({
  activities,
  locale,
  loading,
  settingsMessages,
  formatDate,
}: {
  activities: ActivityRecord[];
  locale: SupportedLocale;
  loading: boolean;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
}) {
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const allLabel = getAppMessages(locale).filterSort.allPosts;

  const countsByType = activities.reduce<Record<string, number>>((acc, item) => {
    const key = getActivityTypeKey(item);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const orderedTypeKeys: Array<keyof typeof settingsMessages.activities.types> = [
    "watch",
    "priceAlert",
    "comment",
    "rating",
    "reaction",
    "message",
    "vote",
    "request",
    "experience",
    "other",
  ];

  const filterOptions = [
    { key: "all", label: allLabel, count: activities.length },
    ...orderedTypeKeys
      .filter((key) => (countsByType[key] ?? 0) > 0)
      .map((key) => ({
        key,
        label: settingsMessages.activities.types[key],
        count: countsByType[key] ?? 0,
      })),
  ];

  const activeFilter =
    selectedType === "all" || (countsByType[selectedType] ?? 0) > 0
      ? selectedType
      : "all";

  const filteredActivities =
    activeFilter === "all"
      ? activities
      : activities.filter((item) => getActivityTypeKey(item) === activeFilter);

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label={settingsMessages.activities.type}
        className="flex flex-wrap items-center gap-2"
      >
        {filterOptions.map((option) => {
          const active = option.key === activeFilter;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setSelectedType((current) =>
                  current === option.key && option.key !== "all" ? "all" : option.key,
                )
              }
              className={[
                "inline-flex min-h-[34px] cursor-pointer items-center gap-2 rounded-[var(--sm-radius-md)] border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
                active
                  ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
              ].join(" ")}
            >
              <span>{option.label}</span>
              <span
                className={[
                  "sm-numeral rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
                  active
                    ? "bg-white/20 text-[var(--sm-primary-contrast)]"
                    : "bg-[var(--sm-surface)] text-[var(--sm-text-muted)]",
                ].join(" ")}
              >
                {option.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5">
        <h3 className="m-0 text-base font-bold text-[var(--sm-text)]">
          {settingsMessages.stats.recentActivities}
        </h3>
        <div className="mt-4 overflow-x-auto">
          <Table<ActivityRecord>
            rowKey={getActivityRowKey}
            loading={loading}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            dataSource={filteredActivities}
            locale={{ emptyText: <AppEmpty description={settingsMessages.stats.empty} /> }}
            columns={[
              {
                title: settingsMessages.activities.time,
                dataIndex: "timestamp",
                key: "timestamp",
                width: 220,
                render: (value: unknown) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(value, locale) ?? settingsMessages.unknownDate}
                  </span>
                ),
              },
              {
                title: settingsMessages.activities.type,
                key: "type",
                width: 180,
                filters: [
                  { text: settingsMessages.activities.types.watch, value: "watch" },
                  { text: settingsMessages.activities.types.priceAlert, value: "priceAlert" },
                  { text: settingsMessages.activities.types.reaction, value: "reaction" },
                  { text: settingsMessages.activities.types.message, value: "message" },
                  { text: settingsMessages.activities.types.request, value: "request" },
                  { text: settingsMessages.activities.types.rating, value: "rating" },
                  { text: settingsMessages.activities.types.comment, value: "comment" },
                  { text: settingsMessages.activities.types.experience, value: "experience" },
                  { text: settingsMessages.activities.types.vote, value: "vote" },
                  { text: settingsMessages.activities.types.other, value: "other" },
                ],
                onFilter: (value, record) => getActivityTypeKey(record) === value,
                render: (_: unknown, record) => (
                  <Tag color="cyan">
                    {settingsMessages.activities.types[getActivityTypeKey(record)]}
                  </Tag>
                ),
              },
              {
                title: settingsMessages.activities.activity,
                key: "activity",
                render: (_: unknown, record) => {
                  const activityText = describeActivity(record, settingsMessages.activities);
                  const activityHref = resolveActivityHref(record);
                  const content = (
                    <div className="line-clamp-2 text-sm font-medium leading-6 text-[var(--sm-text)]">
                      {activityText}
                    </div>
                  );
                  return (
                    <Tooltip title={activityText}>
                      {activityHref ? (
                        <Link
                          href={activityHref}
                          data-nav-link="true"
                          className="block text-inherit no-underline transition hover:text-[var(--sm-link)]"
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </Tooltip>
                  );
                },
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function SettingsMessagesPanel({
  loading,
  detailLoading,
  threads,
  selectedThreadId,
  setSelectedThreadId,
  threadMessages,
  profileId,
  threadText,
  setThreadText,
  onSendMessage,
  locale,
  settingsMessages,
  formatDate,
}: {
  loading: boolean;
  detailLoading: boolean;
  threads: MessageThread[];
  selectedThreadId: string | null;
  setSelectedThreadId: (id: string) => void;
  threadMessages: MessageRecord[];
  profileId: string | null;
  threadText: string;
  setThreadText: (value: string) => void;
  onSendMessage: () => void;
  locale: SupportedLocale;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
}) {
  const activeThread = threads.find((thread) => thread.pkey === selectedThreadId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <div className="flex flex-col rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
        <div className="flex items-center justify-between px-1 pb-2.5">
          <h3 className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
            {settingsMessages.messages.threads}
          </h3>
          {threads.length > 0 ? (
            <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-secondary)]">
              {threads.length}
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col">
          {loading ? (
            <p className="px-1 py-4 text-sm text-[var(--sm-text-muted)]">
              {settingsMessages.messages.loadingThreads}
            </p>
          ) : threads.length > 0 ? (
            <div className="space-y-1.5">
              {threads.map((item) => {
                const isSelected = selectedThreadId === item.pkey;
                return (
                  <button
                    key={item.pkey}
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    className={[
                      "flex w-full cursor-pointer items-center gap-3 rounded-[var(--sm-radius-md)] border px-3 py-2.5 text-left transition",
                      isSelected
                        ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
                        : "border-transparent hover:border-[var(--sm-border-subtle)] hover:bg-[var(--sm-surface)]",
                    ].join(" ")}
                    onClick={() => setSelectedThreadId(item.pkey)}
                  >
                    <Avatar src={item.icon ?? undefined}>{item.name?.charAt(0)}</Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="block truncate text-sm font-semibold text-[var(--sm-text)]">
                          {item.name || settingsMessages.messages.conversationFallback}
                        </span>
                        {typeof item.unreadCount === "number" && item.unreadCount > 0 ? (
                          <span className="sm-numeral inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--sm-primary)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--sm-primary-contrast)]">
                            {item.unreadCount}
                          </span>
                        ) : null}
                      </span>
                      {item.preview ? (
                        <span className="block truncate text-xs text-[var(--sm-text-muted)]">
                          {item.preview}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center py-6">
              <AppEmpty description={settingsMessages.messages.noMessages} />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {activeThread ? (
              <Avatar size={32} src={activeThread.icon ?? undefined}>
                {activeThread.name?.charAt(0)}
              </Avatar>
            ) : null}
            <h3 className="m-0 truncate text-base font-bold text-[var(--sm-text)]">
              {activeThread?.name || settingsMessages.messages.conversation}
            </h3>
          </div>
        </div>

        <div className="mt-4 flex max-h-[26rem] min-h-[14rem] flex-col overflow-y-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4">
          {!selectedThreadId ? (
            <div className="flex flex-1 items-center justify-center">
              <AppEmpty description={settingsMessages.messages.selectThread} />
            </div>
          ) : detailLoading ? (
            <p className="text-sm text-[var(--sm-text-muted)]">
              {settingsMessages.messages.loadingConversation}
            </p>
          ) : threadMessages.length > 0 ? (
            <div className="space-y-3">
              {threadMessages.map((entry) => {
                const selfAuthored = entry.sender_id === profileId;

                return (
                  <div
                    key={entry.pkey}
                    className={[
                      "max-w-[85%] rounded-[var(--sm-radius-lg)] border px-4 py-3 text-sm leading-6 text-[var(--sm-text)]",
                      selfAuthored
                        ? "ml-auto border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
                        : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]",
                    ].join(" ")}
                  >
                    <MarkdownContent
                      content={entry.content ?? ""}
                      className="text-sm leading-6 text-inherit [&_p]:leading-6 [&_p+p]:mt-2"
                    />
                    {entry.timestamp ? (
                      <p className="sm-numeral mt-2 mb-0 text-[11px] uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                        {formatDate(entry.timestamp, locale)}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <AppEmpty description={settingsMessages.messages.noMessages} />
            </div>
          )}
        </div>

        <div className="mt-4 space-y-3">
          <Input.TextArea
            rows={3}
            value={threadText}
            onChange={(event) => setThreadText(event.target.value)}
            onKeyDown={(event) => {
              if (
                (event.metaKey || event.ctrlKey) &&
                event.key === "Enter" &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229 &&
                selectedThreadId
              ) {
                event.preventDefault();
                onSendMessage();
              }
            }}
            placeholder={settingsMessages.messages.replyPlaceholder}
            aria-label={settingsMessages.messages.replyPlaceholder}
            disabled={!selectedThreadId}
          />
          <div className="flex justify-end">
            <Button type="primary" onClick={onSendMessage} disabled={!selectedThreadId}>
              {settingsMessages.messages.send}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsSignInPrompt({
  settingsMessages,
}: {
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
}) {
  return (
    <div className="flex justify-center">
      <div className="sm-hero relative w-full max-w-2xl overflow-hidden px-6 py-12 text-center sm:px-10">
        <div className="relative flex flex-col items-center">
          <div className="mb-6 rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 shadow-[var(--sm-shadow-card)]">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={96}
              height={72}
              className="h-[72px] w-auto"
              preload
            />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--sm-link)]">
            {settingsMessages.introEyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--sm-text)]">
            {settingsMessages.signinPromptTitle}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-[var(--sm-text-secondary)]">
            {settingsMessages.signinPromptDescription}
          </p>
          <AppButtonLink
            href="/login?redirect=%2Fsettings"
            type="primary"
            size="large"
            loadingOnNavigate
            className="mt-8 !h-12 !rounded-[var(--sm-radius-md)] px-8 font-semibold"
          >
            {settingsMessages.signinPromptCta}
          </AppButtonLink>
        </div>
      </div>
    </div>
  );
}

export function SettingsUnpublishedEntitiesPanel({
  loading,
  items,
  locale,
  formatDate,
  onSelectEntity,
  renderEntityCreator,
  totalCount,
}: {
  loading: boolean;
  items: UnpublishedEntityRow[];
  locale: SupportedLocale;
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
  onSelectEntity: (record: UnpublishedEntityRow) => void;
  renderEntityCreator: (entity: EntityRecord, fallbackLabel: string) => React.ReactNode;
  totalCount: number | null;
}) {
  const unpublishedCopy = getCommonMessages(locale).settings.unpublishedPanel;

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-2 text-sm text-[var(--sm-text-secondary)]">
        <span className="inline-flex items-center gap-2 font-semibold text-[var(--sm-text)]">
          {unpublishedCopy.heading}
          {typeof totalCount === "number" ? (
            <span className="sm-numeral rounded-full bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--sm-link)]">
              {totalCount}
            </span>
          ) : null}
        </span>
        <Tooltip title={unpublishedCopy.tooltip}>
          <InfoCircleOutlined className="text-[var(--sm-text-muted)]" />
        </Tooltip>
      </div>
      <Table<UnpublishedEntityRow>
        rowKey="key"
        loading={loading}
        pagination={false}
        dataSource={items}
        locale={{ emptyText: <AppEmpty description={unpublishedCopy.empty} /> }}
        onRow={(record) => ({
          className: "cursor-pointer",
          onClick: (event) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("a, button, input, textarea, .ant-btn, .ant-input, .ant-select")) {
              return;
            }

            onSelectEntity(record);
          },
        })}
        columns={[
          {
            title: unpublishedCopy.typeCol,
            key: "kind",
            render: (_value, record) => (
              <Tag color="blue" className="uppercase">
                {record.kind}
              </Tag>
            ),
          },
          {
            title: unpublishedCopy.titleCol,
            key: "entity",
            render: (_value, record) => (
              <p className="m-0 text-sm font-medium leading-6 text-[var(--sm-text)]">
                {resolveEntityTitle(record.entity, unpublishedCopy.untitled)}
              </p>
            ),
          },
          {
            title: unpublishedCopy.createdAtCol,
            key: "created_at",
            render: (_value, record) =>
              formatDate(resolveEntityDate(record.entity), locale) ?? "N/A",
          },
          {
            title: unpublishedCopy.updatedAtCol,
            key: "updated_at",
            render: (_value, record) =>
              formatDate(readString(record.entity, "updated_at"), locale) ?? "N/A",
          },
          {
            title: unpublishedCopy.createdByCol,
            key: "created_by",
            render: (_value, record) =>
              renderEntityCreator(record.entity, unpublishedCopy.unknown),
          },
        ]}
      />
    </div>
  );
}

export function SettingsRequestsPanel({
  loading,
  requests,
  allRequests,
  settingsMessages,
  isAdminRequestView,
  requestStatusFilters,
  setRequestStatusFilters,
  formatRequestTitle,
  buildRequestHref,
  canOpenRequestDraftEditor,
  onOpenRequestEditor,
  renderRequestOwner,
  formatRequestStatus,
  requestActionId,
  requestCommentDrafts,
  onRequestCommentDraftChange,
  onReviewRequestAction,
  onSaveReviewerComment,
}: {
  loading: boolean;
  requests: RequestRecord[];
  allRequests?: RequestRecord[];
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  isAdminRequestView: boolean;
  requestStatusFilters: string[];
  setRequestStatusFilters: (nextFilters: string[]) => void;
  formatRequestTitle: (record: RequestRecord) => string;
  buildRequestHref: (record: RequestRecord) => string | null;
  canOpenRequestDraftEditor: (record: RequestRecord) => boolean;
  onOpenRequestEditor: (record: RequestRecord) => void | Promise<void>;
  renderRequestOwner: (record: RequestRecord) => React.ReactNode;
  formatRequestStatus: (record: RequestRecord) => React.ReactNode;
  requestActionId: string | null;
  requestCommentDrafts: Record<string, string>;
  onRequestCommentDraftChange: (requestId: string, value: string) => void;
  onReviewRequestAction: (
    record: RequestRecord,
    status: "accepted" | "denied",
    successMessage: string,
  ) => void | Promise<void>;
  onSaveReviewerComment: (record: RequestRecord) => void | Promise<void>;
}) {
  const locale = useLocaleOrDefault();
  const requestTypeLabels = getAppMessages(locale).request.typeLabels;
  const [activeTypeFilter, setActiveTypeFilter] = React.useState<string>("all");

  const statusCountSource = allRequests ?? requests;
  const statusCounts = React.useMemo(() => {
    const counts = { pending: 0, accepted: 0, denied: 0, all: statusCountSource.length };
    for (const record of statusCountSource) {
      counts[resolveRequestStatus(record)] += 1;
    }
    return counts;
  }, [statusCountSource]);

  const selectedStatusKey: "pending" | "accepted" | "denied" | "all" | null =
    requestStatusFilters.length === 0
      ? "all"
      : requestStatusFilters.length === 1 &&
          (requestStatusFilters[0] === "pending" ||
            requestStatusFilters[0] === "accepted" ||
            requestStatusFilters[0] === "denied")
        ? requestStatusFilters[0]
        : null;

  const typeGroups = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of requests) {
      const normalized = normalizeRequestType(record.type) || "__unknown__";
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([key, count]) => ({
      key,
      count,
      label: getRequestTypeLabel(
        key === "__unknown__" ? undefined : key,
        requestTypeLabels,
        settingsMessages.requests.unknown,
      ),
    }));
  }, [requestTypeLabels, requests, settingsMessages.requests.unknown]);

  const effectiveTypeFilter =
    activeTypeFilter !== "all" &&
    typeGroups.some((group) => group.key === activeTypeFilter)
      ? activeTypeFilter
      : "all";

  const displayedRequests = React.useMemo(() => {
    if (effectiveTypeFilter === "all") {
      return requests;
    }
    return requests.filter(
      (record) =>
        (normalizeRequestType(record.type) || "__unknown__") ===
        effectiveTypeFilter,
    );
  }, [effectiveTypeFilter, requests]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label={settingsMessages.requests.status}
            className="inline-flex items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1"
          >
            {(
              [
                { value: "pending", label: settingsMessages.requests.pending, count: statusCounts.pending },
                { value: "accepted", label: settingsMessages.requests.accepted, count: statusCounts.accepted },
                { value: "denied", label: settingsMessages.requests.denied, count: statusCounts.denied },
                { value: "all", label: settingsMessages.requests.all, count: statusCounts.all },
              ] as const
            ).map((opt) => {
              const selected = selectedStatusKey === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setRequestStatusFilters(opt.value === "all" ? [] : [opt.value]);
                    setActiveTypeFilter("all");
                  }}
                  className={[
                    "cursor-pointer rounded-[calc(var(--sm-radius-md)-2px)] px-3.5 py-1.5 text-sm font-semibold transition",
                    selected
                      ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                      : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                  ].join(" ")}
                >
                  {opt.label}
                  <span className="sm-numeral ml-1.5 opacity-75">
                    ({opt.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label={settingsMessages.requests.type}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={effectiveTypeFilter === "all"}
              onClick={() => setActiveTypeFilter("all")}
              className={[
                "cursor-pointer rounded-[var(--sm-radius-pill)] border px-3.5 py-1.5 text-sm font-semibold transition",
                effectiveTypeFilter === "all"
                  ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
              ].join(" ")}
            >
              {settingsMessages.requests.all}
              <span className="sm-numeral ml-1.5 opacity-75">
                ({requests.length})
              </span>
            </button>
            {typeGroups.map((group) => {
              const isActive = effectiveTypeFilter === group.key;
              return (
                <button
                  key={group.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTypeFilter(group.key)}
                  className={[
                    "cursor-pointer rounded-[var(--sm-radius-pill)] border px-3.5 py-1.5 text-sm font-semibold transition",
                    isActive
                      ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                      : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                  ].join(" ")}
                >
                  {group.label}
                  <span className="sm-numeral ml-1.5 opacity-75">
                    ({group.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Table<RequestRecord>
        rowKey="pkey"
        loading={loading}
        pagination={false}
        dataSource={displayedRequests}
      locale={{ emptyText: <AppEmpty description={settingsMessages.requests.empty} /> }}
      onChange={(_pagination, filters) => {
        const nextStatusFilters = Array.isArray(filters.status)
          ? filters.status.filter((value): value is string => typeof value === "string")
          : [];
        setRequestStatusFilters(nextStatusFilters);
      }}
      columns={[
        {
          title: settingsMessages.requests.type,
          dataIndex: "type",
          key: "type",
          render: (value: string | undefined) => (
            <Tag color={getRequestTypeTagColor(value)}>
              {getRequestTypeLabel(
                value,
                requestTypeLabels,
                settingsMessages.requests.unknown,
              )}
            </Tag>
          ),
        },
        {
          title: settingsMessages.requests.title,
          dataIndex: "title",
          key: "title",
          render: (_value: string | undefined, record) => {
            const title = formatRequestTitle(record);
            const href = !isAdminRequestView ? buildRequestHref(record) : null;

            if (href) {
              return (
                <Link
                  href={href}
                  className="line-clamp-2 max-w-xl text-sm font-medium leading-6 text-[var(--sm-link)] underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  {title}
                </Link>
              );
            }

            if (isAdminRequestView && canOpenRequestDraftEditor(record)) {
              return (
                <button
                  type="button"
                  className="line-clamp-2 max-w-xl cursor-pointer text-left text-sm font-medium leading-6 text-[var(--sm-link)] underline"
                  onClick={(event) => {
                    event.stopPropagation();
                    void onOpenRequestEditor(record);
                  }}
                >
                  {title}
                </button>
              );
            }

            return (
              <p className="m-0 line-clamp-2 max-w-xl text-sm leading-6 text-[var(--sm-text-secondary)]">
                {title}
              </p>
            );
          },
        },
        {
          title: settingsMessages.requests.status,
          dataIndex: "status",
          key: "status",
          filters: [
            { text: settingsMessages.requests.pending, value: "pending" },
            { text: settingsMessages.requests.accepted, value: "accepted" },
            { text: settingsMessages.requests.denied, value: "denied" },
          ],
          filteredValue: requestStatusFilters,
          render: (_value: string | undefined, record) => formatRequestStatus(record),
        },
        {
          title: settingsMessages.requests.description,
          dataIndex: "description",
          key: "description",
          render: (value: string | undefined) => (
            <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-[var(--sm-text-secondary)]">
              {value ?? settingsMessages.requests.noDescription}
            </p>
          ),
        },
        {
          title: isAdminRequestView
            ? settingsMessages.requestsAdmin.submitterCol
            : settingsMessages.requests.reviewer,
          key: isAdminRequestView ? "submitter" : "reviewer",
          render: (_value: string | null | undefined, record) => renderRequestOwner(record),
        },
        ...(isAdminRequestView
          ? [{
              title: settingsMessages.requestsAdmin.actionCol,
              key: "action",
              render: (_value: unknown, record: RequestRecord) => (
                <div className="flex items-center gap-2">
                  <Tooltip title={settingsMessages.requestsAdmin.completeAction}>
                    <Button
                      type="text"
                      shape="circle"
                      icon={<CheckOutlined />}
                      aria-label={settingsMessages.requestsAdmin.completeAction}
                      disabled={String(record.status ?? "").trim().toLowerCase() !== "pending"}
                      loading={requestActionId === record.pkey}
                      onClick={(event) => {
                        event.stopPropagation();
                        void onReviewRequestAction(
                          record,
                          "accepted",
                          settingsMessages.requestsAdmin.acceptedToast,
                        );
                      }}
                    />
                  </Tooltip>
                  <Popconfirm
                    title={settingsMessages.requestsAdmin.denyConfirmTitle}
                    okText={settingsMessages.requestsAdmin.denyButton}
                    cancelText={settingsMessages.requestsAdmin.cancelButton}
                    disabled={String(record.status ?? "").trim().toLowerCase() !== "pending"}
                    onConfirm={(event) => {
                      event?.stopPropagation();
                      return onReviewRequestAction(
                        record,
                        "denied",
                        settingsMessages.requestsAdmin.deniedToast,
                      );
                    }}
                  >
                    <Tooltip title={settingsMessages.requestsAdmin.denyAction}>
                      <Button
                        type="text"
                        danger
                        shape="circle"
                        icon={<CloseOutlined />}
                        aria-label={settingsMessages.requestsAdmin.denyAction}
                        disabled={String(record.status ?? "").trim().toLowerCase() !== "pending"}
                        loading={requestActionId === record.pkey}
                        onClick={(event) => event.stopPropagation()}
                      />
                    </Tooltip>
                  </Popconfirm>
                </div>
              ),
            }]
          : []),
      ]}
      expandable={{
        expandedRowRender: (record) => (
          <div className="space-y-3 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)] px-4 py-3 text-sm text-[var(--sm-text-secondary)]">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                {settingsMessages.requests.description}
              </p>
              <MarkdownContent
                content={record.description ?? settingsMessages.requests.noDescription}
                className="text-sm leading-6 text-[var(--sm-text)]"
              />
            </div>
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                {isAdminRequestView
                  ? settingsMessages.requestsAdmin.submitterCol
                  : settingsMessages.requests.reviewer}
              </p>
              <p className="m-0 text-[var(--sm-text)]">{renderRequestOwner(record)}</p>
            </div>
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                {settingsMessages.requestsAdmin.reviewerCommentLabel}
              </p>
              {isAdminRequestView ? (
                <div className="space-y-3">
                  <Input.TextArea
                    rows={4}
                    value={requestCommentDrafts[record.pkey] ?? record.reviewer_comment ?? ""}
                    onChange={(event) => onRequestCommentDraftChange(record.pkey, event.target.value)}
                    placeholder={settingsMessages.reviewerCommentPlaceholder}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="primary"
                      loading={requestActionId === record.pkey}
                      onClick={() => void onSaveReviewerComment(record)}
                    >
                      {settingsMessages.requestsAdmin.saveButton}
                    </Button>
                  </div>
                </div>
              ) : (
                <MarkdownContent
                  content={record.reviewer_comment?.trim() || settingsMessages.requests.noReviewerComment}
                  className="text-sm leading-6 text-[var(--sm-text)]"
                />
              )}
            </div>
          </div>
        ),
        rowExpandable: () => true,
      }}
      />
    </div>
  );
}

export function SettingsUsersPanel({
  loading,
  users,
  locale,
  formatDate,
  searchDraft,
  onSearchDraftChange,
  onSearch,
  currentPage,
  totalUsers,
  permissionFilters,
  resolvePermissionLabel,
  resolvePermissionFilterValue,
  resolveCurrentPermissionPkey,
  isPermissionChangeDisabled,
  permissionActionId,
  permissionOptions,
  onPermissionChange,
  onPageChange,
}: {
  loading: boolean;
  users: AdminUserRecord[];
  locale: SupportedLocale;
  formatDate: (value: unknown, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions) => string | null;
  searchDraft: string;
  onSearchDraftChange: (value: string) => void;
  onSearch: (value: string) => void;
  currentPage: number;
  totalUsers: number;
  permissionFilters: Array<{ text: string; value: string }>;
  resolvePermissionLabel: (record: Record<string, unknown> | null, fallback?: string) => string;
  resolvePermissionFilterValue: (record: AdminUserRecord) => string;
  resolveCurrentPermissionPkey: (record: AdminUserRecord) => string | null;
  isPermissionChangeDisabled: (record: AdminUserRecord) => boolean;
  permissionActionId: string | null;
  permissionOptions: PermissionOption[];
  onPermissionChange: (record: AdminUserRecord, nextPermissionPkey: string) => void | Promise<void>;
  onPageChange: (page: number) => void;
}) {
  const settingsMessages = getCommonMessages(locale).settings;

  return (
    <div className="space-y-4">
      <Input.Search
        allowClear
        placeholder={settingsMessages.userSearchPlaceholder}
        aria-label={settingsMessages.userSearchPlaceholder}
        value={searchDraft}
        onChange={(event) => onSearchDraftChange(event.target.value)}
        onSearch={onSearch}
      />
      <Table<AdminUserRecord>
        rowKey="pkey"
        loading={loading}
        pagination={{
          current: currentPage,
          pageSize: 10,
          total: totalUsers,
          showSizeChanger: false,
          onChange: onPageChange,
        }}
        dataSource={users}
        locale={{ emptyText: <AppEmpty description={settingsMessages.usersPanel.empty} /> }}
        columns={[
          {
            title: settingsMessages.usersPanel.nameCol,
            dataIndex: "name",
            key: "name",
            render: (value: string | null | undefined, record) => (
              <div className="flex items-center gap-3">
                <Avatar src={readString(asRecord(record), "icon") ?? undefined}>
                  {(value?.trim() || record.email?.trim() || "U").slice(0, 1).toUpperCase()}
                </Avatar>
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-medium leading-6 text-[var(--sm-text)]">
                    {value?.trim() || settingsMessages.usersPanel.unknownUser}
                  </p>
                  <p className="m-0 truncate text-xs leading-5 text-[var(--sm-text-muted)]">
                    {record.email?.trim() || "N/A"}
                  </p>
                </div>
              </div>
            ),
          },
          {
            title: settingsMessages.usersPanel.permissionCol,
            dataIndex: "Permission",
            key: "permission",
            filters: permissionFilters,
            onFilter: (value, record) =>
              resolvePermissionFilterValue(record) === String(value),
            render: (value: Record<string, unknown> | null | undefined) => (
              <Tag color="blue">
                {resolvePermissionLabel(
                  asRecord(value),
                  settingsMessages.usersPanel.userRoleFallback,
                )}
              </Tag>
            ),
          },
          {
            title: settingsMessages.usersPanel.lastSignedInCol,
            dataIndex: "last_signed_in_time",
            key: "last_signed_in_time",
            render: (value: string | null | undefined) => formatDate(value, locale) ?? "N/A",
          },
          {
            title: settingsMessages.usersPanel.actionCol,
            key: "action",
            render: (_value: unknown, record) => (
              <Select
                value={resolveCurrentPermissionPkey(record) ?? undefined}
                placeholder={settingsMessages.setPermissionPlaceholder}
                aria-label={settingsMessages.setPermissionPlaceholder}
                style={{ width: 180 }}
                loading={permissionActionId === record.pkey}
                disabled={isPermissionChangeDisabled(record)}
                options={permissionOptions.map((option) => ({
                  label: option.name ?? option.type ?? option.pkey,
                  value: option.pkey,
                }))}
                onClick={(event) => event.stopPropagation()}
                onChange={(value) => void onPermissionChange(record, value)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
