"use client";

import Link from "next/link";
import { Drawer, Table } from "antd";
import type { TableProps } from "antd";
import { usePathname, useRouter } from "next/navigation";
import React from "react";

import { EventCreateAction, EventListControls } from "@/components/page/event/event-list-controls";
import { useLocale } from "@/components/providers/locale-provider";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import {
  EntityRecord,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";
import {
  buildCalendarDays,
  buildCurrentMonthEvents,
  buildDayEvents,
  formatCalendarDayKey,
  formatEventDate,
  formatMonthPath,
  parseMonthDateFromIso,
  readEventRelatedDeals,
  readEventUser,
} from "./event-list-page.helpers";

type EventListPageProps = {
  monthDateIso: string;
  events: EntityRecord[];
  selectedEvent: EntityRecord | null;
};

type EventTableRow = {
  key: string;
  date: string;
  title: string;
  start: string;
  end: string;
  summary: string;
  event: EntityRecord;
};

function EventDetailDrawer({
  event,
  open,
  onClose,
  locale,
}: {
  event: EntityRecord | null;
  open: boolean;
  onClose: () => void;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).eventsPage;
  const selectedUser = readEventUser(event);
  const relatedDeals = React.useMemo(() => readEventRelatedDeals(event), [event]);
  const dimTargetId = event ? `event-detail-content-${resolveEntityId(event, "event")}` : null;
  const selectedUserId =
    selectedUser && typeof selectedUser.pkey === "string" ? selectedUser.pkey : null;
  const selectedUserName =
    selectedUser && typeof selectedUser.name === "string"
      ? selectedUser.name
      : messages.drawer.unknownUser;
  const images = resolveEntityImages(event);

  return (
    <Drawer
      title={event ? resolveEntityTitle(event, messages.table.fallbackEvent) : messages.drawer.title}
      placement="right"
      size="large"
      open={open}
      onClose={onClose}
      destroyOnHidden={false}
    >
      {event ? (
        <div className="space-y-5">
          {images.length ? (
            <div data-edit-dim={dimTargetId ?? undefined}>
              <EntityImageCarousel
                images={images}
                alt={resolveEntityTitle(event, messages.table.fallbackEvent)}
                fit="contain"
                frameClassName="h-[18rem] overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
                imageClassName="bg-[var(--sm-surface)]"
              />
            </div>
          ) : null}
          <div data-edit-dim={dimTargetId ?? undefined}>
            <MarkdownContent
              content={resolveEntityDescription(event) ?? messages.drawer.noDescription}
              className="text-sm leading-7 text-[var(--sm-text-secondary)]"
            />
          </div>
          <EntityManagementPanel
            key={resolveEntityId(event, "event")}
            kind="event"
            entityId={resolveEntityId(event, "event")}
            entityTitle={resolveEntityTitle(event, messages.table.fallbackEvent)}
            entity={event}
            onDeleted={onClose}
            dimTargetId={dimTargetId ?? undefined}
          />
          <div
            data-edit-dim={dimTargetId ?? undefined}
            className="space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 text-sm text-[var(--sm-text-secondary)]"
          >
            <p>
              <span className="font-semibold text-[var(--sm-text)]">{messages.drawer.starts}</span>{" "}
              {formatEventDate(event.start_time, locale) ?? messages.table.notAvailable}
            </p>
            <p>
              <span className="font-semibold text-[var(--sm-text)]">{messages.drawer.ends}</span>{" "}
              {formatEventDate(event.end_time, locale) ?? messages.table.notAvailable}
            </p>
            {selectedUserId ? (
              <p>
                <span className="font-semibold text-[var(--sm-text)]">{messages.drawer.postedBy}</span>{" "}
                <Link
                  href={`/user/${encodeURIComponent(selectedUserId)}`}
                  className="font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {selectedUserName}
                </Link>
              </p>
            ) : null}
          </div>
          {relatedDeals.length ? (
            <div
              data-testid="event-related-deals"
              data-edit-dim={dimTargetId ?? undefined}
              className="space-y-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4"
            >
              <p className="text-sm font-bold text-[var(--sm-text)]">
                {messages.drawer.relatedDeals}
              </p>
              <ul className="space-y-1.5 text-sm">
                {relatedDeals.map((deal) => (
                  <li key={deal.id} className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/news-detail/${encodeURIComponent(deal.id)}`}
                      className="font-semibold text-[var(--sm-link)] hover:underline"
                    >
                      {deal.title}
                    </Link>
                    {deal.itemId ? (
                      <Link
                        href={`/item-detail/${encodeURIComponent(deal.itemId)}`}
                        className="text-xs font-medium text-[var(--sm-text-secondary)] hover:underline"
                      >
                        {deal.itemName ?? messages.drawer.dealItem}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <EmptyStateCard>{messages.drawer.empty}</EmptyStateCard>
      )}
    </Drawer>
  );
}

export function EventListPage({
  monthDateIso,
  events,
  selectedEvent,
}: EventListPageProps) {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).eventsPage;
  const router = useRouter();
  const pathname = usePathname();
  const monthDate = React.useMemo(
    () => parseMonthDateFromIso(monthDateIso),
    [monthDateIso],
  );
  const todayKey = React.useSyncExternalStore(
    () => () => {},
    () => formatCalendarDayKey(new Date()),
    () => null,
  );
  // List view is the default landing mode; the calendar stays one click away.
  const [listMode, setListMode] = React.useState(true);
  const [clientActiveEvent, setClientActiveEvent] = React.useState<EntityRecord | null>(null);
  const [dismissedServerEventId, setDismissedServerEventId] = React.useState<string | null>(null);
  const dayEvents = buildDayEvents(events);
  const calendarDays = buildCalendarDays(monthDate);
  const monthLabel = React.useMemo(
    () =>
      new Intl.DateTimeFormat(getIntlLocale(locale), {
        month: "long",
        year: "numeric",
      }).format(monthDate),
    [locale, monthDate],
  );
  const previousMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  const currentMonthEvents = React.useMemo(
    () => buildCurrentMonthEvents(events, monthDate),
    [events, monthDate],
  );
  const tableRows = React.useMemo<EventTableRow[]>(
    () =>
      currentMonthEvents.map((event, index) => ({
        key: resolveEntityId(event, `event-${index + 1}`),
        date:
          formatEventDate(event.start_time, locale, {
            month: "short",
            day: "numeric",
            year: "numeric",
          }) ?? messages.table.notAvailable,
        title: resolveEntityTitle(event, `${messages.table.fallbackEvent} ${index + 1}`),
        start: formatEventDate(event.start_time, locale) ?? messages.table.notAvailable,
        end: formatEventDate(event.end_time, locale) ?? messages.table.notAvailable,
        summary: resolveEntityDescription(event) ?? messages.table.noDescription,
        event,
      })),
    [currentMonthEvents, locale, messages.table.fallbackEvent, messages.table.noDescription, messages.table.notAvailable],
  );
  const selectedEventId = selectedEvent ? resolveEntityId(selectedEvent) : null;
  const activeEvent =
    clientActiveEvent ?? (selectedEventId && dismissedServerEventId !== selectedEventId ? selectedEvent : null);

  const handleOpenEvent = React.useCallback((event: EntityRecord) => {
    setDismissedServerEventId(null);
    setClientActiveEvent(event);
  }, []);

  const tableColumns = React.useMemo<TableProps<EventTableRow>["columns"]>(
    () => [
      {
        title: messages.table.columns.date,
        dataIndex: "date",
        key: "date",
        width: 140,
      },
      {
        title: messages.table.columns.event,
        dataIndex: "title",
        key: "title",
        render: (value: string, record: EventTableRow) => (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleOpenEvent(record.event);
            }}
            className="cursor-pointer text-left font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
          >
            {value}
          </button>
        ),
      },
      {
        title: messages.table.columns.start,
        dataIndex: "start",
        key: "start",
        width: 180,
      },
      {
        title: messages.table.columns.end,
        dataIndex: "end",
        key: "end",
        width: 180,
      },
      {
        title: messages.table.columns.summary,
        dataIndex: "summary",
        key: "summary",
        ellipsis: true,
      },
    ],
    [handleOpenEvent, messages.table.columns.date, messages.table.columns.end, messages.table.columns.event, messages.table.columns.start, messages.table.columns.summary],
  );

  const handleCloseDrawer = React.useCallback(() => {
    setClientActiveEvent(null);

    if (selectedEventId) {
      setDismissedServerEventId(selectedEventId);
    }

    if (pathname?.includes("/event-list/view/")) {
      router.replace(formatMonthPath(monthDate), { scroll: false });
    }
  }, [monthDate, pathname, router, selectedEventId]);

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        compact
        aside={
          <div className="flex flex-col items-stretch gap-3 lg:items-end">
            <div className="flex w-full flex-wrap items-center gap-2.5">
              <EventListControls
                previousMonthHref={formatMonthPath(previousMonth)}
                currentMonthHref="/event-list"
                nextMonthHref={formatMonthPath(nextMonth)}
              />
              <div className="ml-auto">
                <EventCreateAction />
              </div>
            </div>
            <div className="inline-flex self-end rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setListMode(false)}
                aria-pressed={!listMode}
                className={[
                  "cursor-pointer rounded-[var(--sm-radius-sm)] px-3 py-1.5 transition",
                  !listMode
                    ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                    : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                {messages.controls.calendar}
              </button>
              <button
                type="button"
                onClick={() => setListMode(true)}
                aria-pressed={listMode}
                className={[
                  "cursor-pointer rounded-[var(--sm-radius-sm)] px-3 py-1.5 transition",
                  listMode
                    ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                    : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                {messages.controls.list}
              </button>
            </div>
          </div>
        }
      />

      {!listMode ? (
        <div className="sm-card p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-[var(--sm-text)] sm:text-xl">
              {monthLabel}
            </h2>
            <span className="sm-numeral text-xs font-semibold text-[var(--sm-text-muted)]">
              {currentMonthEvents.length}
            </span>
          </div>
          <div className="overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]">
            <div className="grid grid-cols-7 border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-center text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.weekdays.map((label) => (
                <div key={label} className="px-2 py-2.5">
                  {label}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {calendarDays.map((day) => {
                const key = formatCalendarDayKey(day);
                const items = dayEvents[key] ?? [];
                const inMonth = day.getMonth() === monthDate.getMonth();
                const isToday = todayKey !== null && key === todayKey;

                return (
                  <div
                    key={key}
                    className={[
                      "min-h-[6.5rem] border-b border-r border-[var(--sm-border-subtle)] p-2.5",
                      isToday
                        ? "bg-[var(--sm-surface-tint)] ring-2 ring-inset ring-[var(--sm-brand-500)]"
                        : inMonth
                          ? "bg-[var(--sm-surface)]"
                          : "bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={[
                          "sm-numeral text-xs font-semibold sm:text-sm",
                          isToday
                            ? "inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--sm-primary)] px-1.5 text-[var(--sm-primary-contrast)]"
                            : inMonth
                              ? "text-[var(--sm-text)]"
                              : "text-[var(--sm-text-muted)]",
                        ].join(" ")}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {items.slice(0, 2).map((event) => {
                        const id = resolveEntityId(event);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => handleOpenEvent(event)}
                            className="block w-full cursor-pointer truncate rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-1 text-left text-[0.72rem] font-medium leading-4 text-[var(--sm-text)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
                          >
                            {resolveEntityTitle(event, messages.table.fallbackEvent)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="sm-card p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--sm-text)]">{messages.table.title}</h2>
          <div className="mt-5">
            {tableRows.length > 0 ? (
              <Table<EventTableRow>
                rowKey="key"
                columns={tableColumns}
                dataSource={tableRows}
                pagination={false}
                rowClassName={() => "cursor-pointer"}
                onRow={(record) => ({
                  onClick: () => handleOpenEvent(record.event),
                })}
                scroll={{ x: 860 }}
              />
            ) : (
              <EmptyStateCard>{messages.table.empty}</EmptyStateCard>
            )}
          </div>
        </div>
      )}
      <EventDetailDrawer
        event={activeEvent}
        open={Boolean(activeEvent)}
        onClose={handleCloseDrawer}
        locale={locale}
      />
    </section>
  );
}
