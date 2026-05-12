"use client";

import Link from "next/link";
import { Drawer, Switch, Table } from "antd";
import type { TableProps } from "antd";
import { usePathname, useRouter } from "next/navigation";
import React from "react";

import { EventCreateAction, EventListControls } from "@/components/page/event/event-list-controls";
import { useLocale } from "@/components/providers/locale-provider";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  EntityRecord,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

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

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function startOfGrid(date: Date) {
  const start = startOfMonth(date);
  const day = start.getDay();
  const result = new Date(start);
  result.setDate(result.getDate() - day);
  return result;
}

function formatMonthPath(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `/event-list/${year}-${month}`;
}

function formatEventDate(
  value: unknown,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(
    locale,
    options ?? {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  ).format(date);
}

function buildDayEvents(events: EntityRecord[]) {
  return events.reduce<Record<string, EntityRecord[]>>((result, event) => {
    const start = typeof event.start_time === "string" ? new Date(event.start_time) : null;
    if (!start || Number.isNaN(start.getTime())) {
      return result;
    }

    const key = start.toISOString().slice(0, 10);
    result[key] = [...(result[key] ?? []), event];
    return result;
  }, {});
}

function buildCalendarDays(monthDate: Date) {
  const first = startOfGrid(monthDate);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(first);
    day.setDate(first.getDate() + index);
    return day;
  });
}

function isSameCalendarDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function readEventUser(event: EntityRecord | null) {
  return event && typeof event.User === "object" && event.User
    ? (event.User as Record<string, unknown>)
    : null;
}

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
      destroyOnClose={false}
    >
      {event ? (
        <div className="space-y-5">
          {images.length ? (
            <div data-edit-dim={dimTargetId ?? undefined}>
              <EntityImageCarousel
                images={images}
                alt={resolveEntityTitle(event, messages.table.fallbackEvent)}
                fit="contain"
                frameClassName="h-[18rem] overflow-hidden rounded-[1.25rem] border border-[#d9eeee] bg-white"
                imageClassName="bg-white"
              />
            </div>
          ) : null}
          <div data-edit-dim={dimTargetId ?? undefined}>
            <MarkdownContent
              content={resolveEntityDescription(event) ?? messages.drawer.noDescription}
              className="text-sm leading-7 text-slate-600"
            />
          </div>
          <EntityManagementPanel
            kind="event"
            entityId={resolveEntityId(event, "event")}
            entityTitle={resolveEntityTitle(event, messages.table.fallbackEvent)}
            entity={event}
            onDeleted={onClose}
            dimTargetId={dimTargetId ?? undefined}
          />
          <div data-edit-dim={dimTargetId ?? undefined} className="space-y-3 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-900">{messages.drawer.starts}</span>{" "}
              {formatEventDate(event.start_time, locale) ?? messages.table.notAvailable}
            </p>
            <p>
              <span className="font-semibold text-slate-900">{messages.drawer.ends}</span>{" "}
              {formatEventDate(event.end_time, locale) ?? messages.table.notAvailable}
            </p>
            {selectedUserId ? (
              <p>
                <span className="font-semibold text-slate-900">{messages.drawer.postedBy}</span>{" "}
                <Link
                  href={`/user/${encodeURIComponent(selectedUserId)}`}
                  className="text-[#007c83] underline"
                >
                  {selectedUserName}
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
          {messages.drawer.empty}
        </div>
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
  const monthDate = React.useMemo(() => new Date(monthDateIso), [monthDateIso]);
  const today = React.useMemo(() => new Date(), []);
  const [listMode, setListMode] = React.useState(false);
  const [clientActiveEvent, setClientActiveEvent] = React.useState<EntityRecord | null>(null);
  const [dismissedServerEventId, setDismissedServerEventId] = React.useState<string | null>(null);
  const dayEvents = buildDayEvents(events);
  const calendarDays = buildCalendarDays(monthDate);
  const previousMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  const currentMonthStart = startOfMonth(monthDate);
  const currentMonthEnd = endOfMonth(monthDate);
  const currentMonthEvents = events
    .filter((event) => {
      const start = typeof event.start_time === "string" ? new Date(event.start_time) : null;
      return start && start >= currentMonthStart && start <= currentMonthEnd;
    })
    .sort((left, right) => {
      const leftTime = typeof left.start_time === "string" ? new Date(left.start_time).getTime() : 0;
      const rightTime = typeof right.start_time === "string" ? new Date(right.start_time).getTime() : 0;
      return leftTime - rightTime;
    });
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
        render: (value: string) => <span className="font-medium text-slate-900">{value}</span>,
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
    [messages.table.columns.date, messages.table.columns.end, messages.table.columns.event, messages.table.columns.start, messages.table.columns.summary],
  );
  const selectedEventId = selectedEvent ? resolveEntityId(selectedEvent) : null;
  const activeEvent =
    clientActiveEvent ?? (selectedEventId && dismissedServerEventId !== selectedEventId ? selectedEvent : null);

  const handleOpenEvent = React.useCallback((event: EntityRecord) => {
    setDismissedServerEventId(null);
    setClientActiveEvent(event);
  }, []);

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
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        aside={
          <div className="flex flex-col items-stretch gap-3 lg:items-end">
            <div className="flex w-full flex-wrap items-center gap-3">
              <EventListControls
                previousMonthHref={formatMonthPath(previousMonth)}
                currentMonthHref="/event-list"
                nextMonthHref={formatMonthPath(nextMonth)}
              />
              <div className="ml-auto">
                <EventCreateAction />
              </div>
            </div>
            <div className="inline-flex items-center gap-3 self-end rounded-full border border-[#d7eeee] bg-white/85 px-4 py-2 text-sm text-slate-600 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
              <span className={listMode ? "text-slate-400" : "font-semibold text-slate-900"}>
                {messages.controls.calendar}
              </span>
              <Switch checked={listMode} onChange={setListMode} />
              <span className={listMode ? "font-semibold text-slate-900" : "text-slate-400"}>
                {messages.controls.list}
              </span>
            </div>
          </div>
        }
      />

      {!listMode ? (
        <div className="space-y-6">
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <div className="overflow-hidden rounded-[1.25rem] border border-slate-200">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-[#f7fbfb] text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                {messages.weekdays.map((label) => (
                  <div key={label} className="px-2 py-2.5">
                    {label}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {calendarDays.map((day) => {
                  const key = day.toISOString().slice(0, 10);
                  const items = dayEvents[key] ?? [];
                  const inMonth = day.getMonth() === monthDate.getMonth();
                  const isToday = isSameCalendarDay(day, today);

                  return (
                    <div
                      key={key}
                      className={[
                        "min-h-[6.75rem] border-b border-r border-slate-200 p-2.5",
                        isToday
                          ? "bg-[linear-gradient(180deg,#ecfffd,#f8ffff)] ring-2 ring-inset ring-[#00a7a7]"
                          : inMonth
                            ? "bg-white"
                            : "bg-slate-50/70 text-slate-400",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={[
                            "text-xs font-medium sm:text-sm",
                            isToday
                              ? "rounded-full bg-[#00a7a7] px-2 py-0.5 font-semibold text-white"
                              : "",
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
                              className="block w-full cursor-pointer rounded-lg bg-[#f6fbfb] px-2 py-1.5 text-left text-[0.7rem] leading-4 text-slate-700 transition hover:bg-[#ecf8f8]"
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
        </div>
      ) : (
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">{messages.table.title}</h2>
          <div className="mt-6">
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
              <div className="rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
                {messages.table.empty}
              </div>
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
