"use client";

import React from "react";
import {
  CalendarOutlined,
  CheckOutlined,
  DownloadOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  ShareAltOutlined,
  TagOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Drawer } from "antd";
import Link from "next/link";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  buildEventIcsContent,
  buildGoogleCalendarUrl,
  EVENT_TYPE_META,
  formatEventCountdown,
  formatEventDate,
  formatEventDuration,
  readEventMetadata,
  readEventRelatedDeals,
  readEventUser,
  resolveEventDateBounds,
  resolveEventStatus,
} from "./event-list-page.helpers";

type EventDetailDrawerProps = {
  event: EntityRecord | null;
  open: boolean;
  onClose: () => void;
  locale: SupportedLocale;
  referenceTime: number;
};

const STATUS_BADGE_STYLES = {
  live: {
    className:
      "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]",
    dotClassName: "bg-[var(--sm-accent-emerald)]",
  },
  upcoming: {
    className:
      "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
    dotClassName: "bg-sky-500",
  },
  ended: {
    className:
      "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
    dotClassName: "bg-[var(--sm-text-muted)]",
  },
} as const;

export function EventDetailDrawer({
  event,
  open,
  onClose,
  locale,
  referenceTime,
}: EventDetailDrawerProps) {
  const messages = getAppMessages(locale).eventsPage;
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const eventId = event ? resolveEntityId(event, "event") : null;
  const title = event
    ? resolveEntityTitle(event, messages.table.fallbackEvent)
    : messages.drawer.title;
  const selectedUser = readEventUser(event);
  const relatedDeals = React.useMemo(() => readEventRelatedDeals(event), [event]);
  const dimTargetId = eventId ? `event-detail-content-${eventId}` : null;
  const selectedUserId =
    selectedUser && typeof selectedUser.pkey === "string" ? selectedUser.pkey : null;
  const selectedUserName =
    selectedUser && typeof selectedUser.name === "string"
      ? selectedUser.name
      : messages.drawer.unknownUser;
  const images = resolveEntityImages(event);
  const meta = readEventMetadata(event);
  const typeMeta = EVENT_TYPE_META[meta.eventType];
  const status = event ? resolveEventStatus(event, referenceTime) : null;
  const statusBadge = status ? STATUS_BADGE_STYLES[status] : null;
  const statusLabels = {
    live: messages.statusLive,
    upcoming: messages.statusUpcoming,
    ended: messages.statusEnded,
  } as const;
  const eventTypeLabel = messages.types[meta.eventType];
  const countdown = event ? formatEventCountdown(event, referenceTime, locale) : null;
  const duration = event ? formatEventDuration(event, locale) : null;
  const googleCalendarUrl = event ? buildGoogleCalendarUrl(event) : null;
  const icsContent = event ? buildEventIcsContent(event) : null;
  const copied = Boolean(eventId && copiedId === eventId);

  const handleDownloadIcs = () => {
    if (!icsContent || !event) return;
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    link.href = url;
    link.download = `${safeSlug || "event"}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyEventLink = async () => {
    if (!eventId || typeof window === "undefined") return;
    const shareUrl = new URL(
      `/event-list/view/${encodeURIComponent(eventId)}`,
      window.location.origin,
    ).toString();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(eventId);
        if (copyTimerRef.current) {
          clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
      }
    } catch {
      // Ignore denied clipboard permissions.
    }
  };

  const dateFormatOptions: Intl.DateTimeFormatOptions = meta.allDay
    ? { month: "short", day: "numeric", year: "numeric" }
    : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
  const dateBounds = event ? resolveEventDateBounds(event) : null;
  const formattedStart = dateBounds
    ? new Intl.DateTimeFormat(locale, dateFormatOptions).format(dateBounds.start)
    : (formatEventDate(event?.start_time, locale, dateFormatOptions) ??
        messages.table.notAvailable);
  const formattedEnd = dateBounds
    ? new Intl.DateTimeFormat(locale, dateFormatOptions).format(dateBounds.end)
    : (formatEventDate(event?.end_time, locale, dateFormatOptions) ??
        messages.table.notAvailable);

  return (
    <Drawer
      title={title}
      placement="right"
      size="large"
      open={open}
      onClose={onClose}
      destroyOnHidden={false}
    >
      {event && eventId ? (
        <div className="space-y-5">
          <div
            data-edit-dim={dimTargetId ?? undefined}
            className="flex flex-wrap items-center gap-2"
          >
            {statusBadge && status ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-xs font-bold ${statusBadge.className}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClassName}`}
                />
                {statusLabels[status]}
              </span>
            ) : null}

            <span
              className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}
            >
              {eventTypeLabel}
            </span>

            {countdown && status !== "ended" ? (
              <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
                {countdown}
              </span>
            ) : null}

            {meta.allDay ? (
              <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--sm-text-muted)]">
                {messages.allDay}
              </span>
            ) : null}
          </div>

          <div
            data-edit-dim={dimTargetId ?? undefined}
            className="flex flex-wrap items-center gap-2"
          >
            {meta.website ? (
              <AppButtonLink
                href={meta.website}
                target="_blank"
                type="primary"
                icon={<ExportOutlined aria-hidden="true" />}
              >
                {messages.visitWebsite}
              </AppButtonLink>
            ) : null}
            {googleCalendarUrl ? (
              <AppButtonLink
                href={googleCalendarUrl}
                target="_blank"
                icon={<CalendarOutlined aria-hidden="true" />}
              >
                {messages.googleCalendar}
              </AppButtonLink>
            ) : null}
            {icsContent ? (
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 text-xs font-semibold text-[var(--sm-text)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
              >
                <DownloadOutlined aria-hidden="true" />
                {messages.downloadIcs}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                void handleCopyEventLink();
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 text-xs font-semibold text-[var(--sm-text)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
            >
              {copied ? (
                <CheckOutlined aria-hidden="true" />
              ) : (
                <ShareAltOutlined aria-hidden="true" />
              )}
              {copied ? messages.copied : messages.copyLink}
            </button>
          </div>

          {images.length ? (
            <div data-edit-dim={dimTargetId ?? undefined}>
              <EntityImageCarousel
                images={images}
                alt={title}
                fit="contain"
                frameClassName="h-[18rem] overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
                imageClassName="bg-[var(--sm-surface)]"
              />
            </div>
          ) : null}

          <dl
            data-edit-dim={dimTargetId ?? undefined}
            className="grid gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 text-sm sm:grid-cols-2"
          >
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {messages.drawer.starts}
              </dt>
              <dd className="sm-numeral mt-1 font-medium text-[var(--sm-text)]">
                {formattedStart}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {messages.drawer.ends}
              </dt>
              <dd className="sm-numeral mt-1 font-medium text-[var(--sm-text)]">
                {formattedEnd}
              </dd>
            </div>
            {duration ? (
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {messages.durationLabel}
                </dt>
                <dd className="sm-numeral mt-1 font-medium text-[var(--sm-text)]">
                  {duration}
                </dd>
              </div>
            ) : null}
            {!meta.allDay && meta.timezone && !meta.ignoreTimezone ? (
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {messages.timezoneLabel}
                </dt>
                <dd className="mt-1 font-medium text-[var(--sm-text)]">
                  {meta.timezone}
                </dd>
              </div>
            ) : null}
            {meta.organizer ? (
              <div>
                <dt className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  <TeamOutlined aria-hidden="true" />
                  {messages.organizerLabel}
                </dt>
                <dd className="mt-1 font-medium wrap-anywhere text-[var(--sm-text)]">
                  {meta.organizer}
                </dd>
              </div>
            ) : null}
            {meta.location ? (
              <div>
                <dt className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  <EnvironmentOutlined aria-hidden="true" />
                  {messages.locationLabel}
                </dt>
                <dd className="mt-1 font-medium wrap-anywhere text-[var(--sm-text)]">
                  {meta.location}
                </dd>
              </div>
            ) : null}
            {selectedUserId ? (
              <div className="sm:col-span-2 border-t border-[var(--sm-border-subtle)] pt-2.5">
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {messages.drawer.postedBy}
                </dt>
                <dd className="mt-1">
                  <Link
                    href={`/user/${encodeURIComponent(selectedUserId)}`}
                    className="font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    {selectedUserName}
                  </Link>
                </dd>
              </div>
            ) : null}
          </dl>

          <div
            data-edit-dim={dimTargetId ?? undefined}
            className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4"
          >
            <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.aboutEvent}
            </h3>
            <MarkdownContent
              content={resolveEntityDescription(event) ?? messages.drawer.noDescription}
              className="text-sm leading-7 text-[var(--sm-text-secondary)]"
            />
          </div>

          {relatedDeals.length ? (
            <div
              data-testid="event-related-deals"
              data-edit-dim={dimTargetId ?? undefined}
              className="space-y-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--sm-text)]">
                  <TagOutlined aria-hidden="true" className="text-[var(--sm-link)]" />
                  {messages.drawer.relatedDeals}
                </h3>
                <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                  {relatedDeals.length}
                </span>
              </div>
              <ul className="divide-y divide-[var(--sm-border-subtle)] text-sm">
                {relatedDeals.map((deal) => (
                  <li
                    key={deal.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <Link
                      href={`/news-detail/${encodeURIComponent(deal.id)}`}
                      className="font-semibold text-[var(--sm-link)] hover:underline"
                    >
                      {deal.title}
                    </Link>
                    {deal.itemId ? (
                      <Link
                        href={`/item-detail/${encodeURIComponent(deal.itemId)}`}
                        className="rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--sm-text-secondary)] hover:border-[var(--sm-brand-300)] hover:text-[var(--sm-link)]"
                      >
                        {deal.itemName ?? messages.drawer.dealItem}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <EntityManagementPanel
            key={eventId}
            kind="event"
            entityId={eventId}
            entityTitle={title}
            entity={event}
            onDeleted={onClose}
            dimTargetId={dimTargetId ?? undefined}
          />
        </div>
      ) : (
        <EmptyStateCard>{messages.drawer.empty}</EmptyStateCard>
      )}
    </Drawer>
  );
}
