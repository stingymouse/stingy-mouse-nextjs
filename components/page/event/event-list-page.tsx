"use client";

import React from "react";
import {
  AppstoreOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  SearchOutlined,
  TagOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { EventDetailDrawer } from "@/components/page/event/event-detail-drawer";
import { EventInsightsPanel } from "@/components/page/event/event-insights-panel";
import {
  EventCreateAction,
  EventListControls,
} from "@/components/page/event/event-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import { useLocale } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale } from "@/i18n/locale";
import {
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  buildCalendarDays,
  buildCurrentMonthEvents,
  buildDayEventSpans,
  EVENT_TYPE_META,
  formatCalendarDayKey,
  formatEventCountdown,
  formatEventDate,
  formatEventDuration,
  formatEventExcerpt,
  formatEventScheduleRange,
  formatMonthPath,
  getEventDurationMs,
  parseMonthDateFromIso,
  readEventMetadata,
  readEventRelatedDeals,
  readEventType,
  resolveEventDateBounds,
  resolveEventStatus,
  type EventCategoryType,
  type EventLifecycleStatus,
} from "./event-list-page.helpers";

type EventListPageProps = {
  monthDateIso: string;
  events: EntityRecord[];
  yearEvents?: EntityRecord[];
  upcomingEvents?: EntityRecord[];
  selectedEvent: EntityRecord | null;
};

type EventSortKey = "soonest" | "deals" | "duration" | "name";
type ListLayoutMode = "cards" | "table";

const STATUS_PILL_STYLES: Record<
  EventLifecycleStatus,
  { className: string }
> = {
  live: {
    className:
      "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]",
  },
  upcoming: {
    className:
      "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
  },
  ended: {
    className:
      "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
  },
};

function subscribeNoop() {
  return () => {};
}

function getClientReferenceTime() {
  // Minute-bucketed timestamp keeps useSyncExternalStore's snapshot stable
  // during React commits while staying accurate for live countdowns.
  return Math.floor(Date.now() / 60_000) * 60_000;
}

function getClientTodayKey() {
  return formatCalendarDayKey(new Date());
}

export function EventListPage({
  monthDateIso,
  events,
  yearEvents,
  upcomingEvents,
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
  const referenceTime = React.useSyncExternalStore(
    subscribeNoop,
    getClientReferenceTime,
    () => monthDate.getTime(),
  );
  const todayKey = React.useSyncExternalStore(
    subscribeNoop,
    getClientTodayKey,
    () => null,
  );

  // List view is the default landing mode; the calendar stays one click away.
  const [listMode, setListMode] = React.useState(true);
  const [listLayout, setListLayout] = React.useState<ListLayoutMode>("cards");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedType, setSelectedType] = React.useState<EventCategoryType | "all">("all");
  const [selectedStatus, setSelectedStatus] = React.useState<EventLifecycleStatus | "all">("all");
  const [onlyWithDeals, setOnlyWithDeals] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<EventSortKey>("soonest");
  const [expandedDays, setExpandedDays] = React.useState<Record<string, boolean>>({});
  const [clientActiveEvent, setClientActiveEvent] = React.useState<EntityRecord | null>(null);
  const [dismissedServerEventId, setDismissedServerEventId] = React.useState<string | null>(null);

  const calendarDays = React.useMemo(() => buildCalendarDays(monthDate), [monthDate]);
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
  const previousYear = new Date(monthDate.getFullYear() - 1, monthDate.getMonth(), 1);
  const nextYear = new Date(monthDate.getFullYear() + 1, monthDate.getMonth(), 1);

  const currentMonthEvents = React.useMemo(
    () => buildCurrentMonthEvents(events, monthDate),
    [events, monthDate],
  );

  const matchesFilters = React.useCallback(
    (event: EntityRecord) => {
      if (selectedType !== "all" && readEventType(event) !== selectedType) {
        return false;
      }
      if (
        selectedStatus !== "all" &&
        resolveEventStatus(event, referenceTime) !== selectedStatus
      ) {
        return false;
      }
      if (onlyWithDeals && readEventRelatedDeals(event).length === 0) {
        return false;
      }
      const term = searchQuery.trim().toLowerCase();
      if (!term) {
        return true;
      }
      const meta = readEventMetadata(event);
      const title = resolveEntityTitle(event, "").toLowerCase();
      const description = (resolveEntityDescription(event) ?? "").toLowerCase();
      const dealTitles = readEventRelatedDeals(event)
        .map((deal) => `${deal.title} ${deal.itemName ?? ""}`)
        .join(" ")
        .toLowerCase();
      return (
        title.includes(term) ||
        description.includes(term) ||
        (meta.organizer?.toLowerCase().includes(term) ?? false) ||
        (meta.location?.toLowerCase().includes(term) ?? false) ||
        dealTitles.includes(term)
      );
    },
    [selectedType, selectedStatus, onlyWithDeals, searchQuery, referenceTime],
  );

  const filteredMonthEvents = React.useMemo(() => {
    const filtered = currentMonthEvents.filter(matchesFilters);
    if (sortBy === "soonest") {
      return filtered;
    }

    return [...filtered].sort((left, right) => {
      if (sortBy === "deals") {
        return readEventRelatedDeals(right).length - readEventRelatedDeals(left).length;
      }
      if (sortBy === "duration") {
        return getEventDurationMs(right) - getEventDurationMs(left);
      }
      return resolveEntityTitle(left, "").localeCompare(resolveEntityTitle(right, ""));
    });
  }, [currentMonthEvents, matchesFilters, sortBy]);

  const filteredCalendarSpans = React.useMemo(
    () => buildDayEventSpans(events.filter(matchesFilters), calendarDays),
    [events, matchesFilters, calendarDays],
  );

  const hasActiveFilters =
    selectedType !== "all" ||
    selectedStatus !== "all" ||
    onlyWithDeals ||
    searchQuery.trim().length > 0;

  const selectedEventId = selectedEvent ? resolveEntityId(selectedEvent) : null;
  const activeEvent =
    clientActiveEvent ??
    (selectedEventId && dismissedServerEventId !== selectedEventId ? selectedEvent : null);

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

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedType("all");
    setSelectedStatus("all");
    setOnlyWithDeals(false);
  };

  const statusLabels = {
    live: messages.statusLive,
    upcoming: messages.statusUpcoming,
    ended: messages.statusEnded,
  } as const;

  return (
    <section className="min-w-0 max-w-full space-y-6 overflow-x-clip pt-2 sm:pt-4">
      <header className="sm-card @container p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {messages.eyebrow}
            </span>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
              {messages.title}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--sm-text-secondary)]">
              {messages.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <EventCreateAction />
          </div>
        </div>
      </header>

      <EventInsightsPanel
        monthEvents={currentMonthEvents}
        yearEvents={yearEvents ?? events}
        upcomingEvents={upcomingEvents}
        monthDate={monthDate}
        locale={locale}
        referenceTime={referenceTime}
        selectedType={selectedType}
        onSelectType={setSelectedType}
        onInspectEvent={handleOpenEvent}
        section="upcoming"
      />

      <section aria-label={monthLabel} className="sm-card min-w-0 max-w-full space-y-5 overflow-hidden p-4 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-[var(--sm-border-subtle)] pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-lg text-[var(--sm-link)]"
              >
                <CalendarOutlined aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-2xl leading-tight font-extrabold tracking-tight text-[var(--sm-text)] sm:text-3xl">
                    {monthLabel}
                  </h2>
                  <span className="sm-numeral inline-flex min-w-7 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-sm font-bold text-[var(--sm-link)]">
                    {filteredMonthEvents.length}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[var(--sm-text-muted)]">
                  {messages.table.title}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <EventListControls
                previousMonthHref={formatMonthPath(previousMonth)}
                currentMonthHref="/event-list"
                nextMonthHref={formatMonthPath(nextMonth)}
              />
              <div className="inline-flex items-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-xs font-semibold">
                <Link
                  href={formatMonthPath(previousYear)}
                  prefetch={false}
                  className="inline-flex h-9 items-center border-r border-[var(--sm-border)] px-2.5 text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
                >
                  {previousYear.getFullYear()}
                </Link>
                <Link
                  href={formatMonthPath(nextYear)}
                  prefetch={false}
                  className="inline-flex h-9 items-center px-2.5 text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
                >
                  {nextYear.getFullYear()}
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label={messages.filterStatusAria}
                className="flex flex-wrap items-center gap-1.5"
              >
                {(
                  [
                    { key: "all", label: messages.statusAll },
                    { key: "live", label: messages.statusLive },
                    { key: "upcoming", label: messages.statusUpcoming },
                    { key: "ended", label: messages.statusEnded },
                  ] as const
                ).map((option) => {
                  const active = selectedStatus === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedStatus(option.key)}
                      className={[
                        "min-h-9 cursor-pointer rounded-[var(--sm-radius-pill)] border px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:px-2.5 sm:py-1",
                        active
                          ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                          : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-pressed={onlyWithDeals}
                onClick={() => setOnlyWithDeals((prev) => !prev)}
                className={[
                  "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-[var(--sm-radius-pill)] border px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:px-2.5 sm:py-1",
                  onlyWithDeals
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                <TagOutlined aria-hidden="true" />
                {messages.withLinkedDeals}
              </button>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {messages.resetFilters}
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex items-center">
                <SearchOutlined
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 text-xs text-[var(--sm-text-muted)]"
                />
                <input
                  type="search"
                  aria-label={messages.searchAria}
                  placeholder={messages.searchPlaceholder}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="h-10 w-full rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] pr-3 pl-8 text-xs text-[var(--sm-text)] placeholder:text-[var(--sm-text-muted)] focus:border-[var(--sm-brand-500)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40 sm:h-9 sm:w-64"
                />
              </div>

              {listMode ? (
                <>
                  <select
                    aria-label={messages.sortAria}
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as EventSortKey)}
                    className="h-10 min-w-40 cursor-pointer rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs leading-normal font-semibold text-[var(--sm-text)] focus:border-[var(--sm-brand-500)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40 sm:h-9"
                  >
                    <option value="soonest">{messages.sortSoonest}</option>
                    <option value="deals">{messages.sortDeals}</option>
                    <option value="duration">{messages.sortDuration}</option>
                    <option value="name">{messages.sortName}</option>
                  </select>

                  <div
                    role="group"
                    aria-label={messages.listPresentationAria}
                    className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
                  >
                    <button
                      type="button"
                      aria-label={messages.cardViewAria}
                      aria-pressed={listLayout === "cards"}
                      onClick={() => setListLayout("cards")}
                      className={[
                        "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                        listLayout === "cards"
                          ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                          : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <AppstoreOutlined aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={messages.tableViewAria}
                      aria-pressed={listLayout === "table"}
                      onClick={() => setListLayout("table")}
                      className={[
                        "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                        listLayout === "table"
                          ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                          : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <UnorderedListOutlined aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : null}

              <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5 text-xs font-semibold">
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
          </div>
        </div>

        {!listMode ? (
          <div className="overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]">
            <div className="min-w-[44rem]">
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
                  const items = filteredCalendarSpans[key] ?? [];
                  const inMonth = day.getMonth() === monthDate.getMonth();
                  const isToday = todayKey !== null && key === todayKey;
                  const isExpanded = Boolean(expandedDays[key]);
                  const visibleItems = isExpanded ? items : items.slice(0, 3);
                  const hiddenCount = items.length - visibleItems.length;

                  return (
                    <div
                      key={key}
                      className={[
                        "min-h-[7rem] border-b border-r border-[var(--sm-border-subtle)] p-2",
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
                        {items.length > 0 ? (
                          <span className="sm-numeral text-[10px] font-semibold text-[var(--sm-text-muted)]">
                            {items.length}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {visibleItems.map((event) => {
                          const id = resolveEntityId(event);
                          const typeMeta = EVENT_TYPE_META[readEventType(event)];
                          return (
                            <button
                              key={`${key}-${id}`}
                              type="button"
                              onClick={() => handleOpenEvent(event)}
                              className={`block w-full cursor-pointer truncate rounded-[var(--sm-radius-sm)] border px-2 py-1 text-left text-[0.72rem] leading-4 font-medium transition ${typeMeta.calendarPillClass}`}
                            >
                              {resolveEntityTitle(event, messages.table.fallbackEvent)}
                            </button>
                          );
                        })}
                        {hiddenCount > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDays((prev) => ({ ...prev, [key]: true }))
                            }
                            className="block w-full cursor-pointer px-1 text-left text-[11px] font-semibold text-[var(--sm-link)] hover:underline"
                          >
                            {formatMessage(messages.moreCount, { count: hiddenCount })}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : filteredMonthEvents.length === 0 ? (
          <EmptyStateCard>
            {hasActiveFilters
              ? messages.noFilterMatches
              : messages.table.empty}
          </EmptyStateCard>
        ) : listLayout === "cards" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredMonthEvents.map((event, index) => {
              const id = resolveEntityId(event, `event-${index + 1}`);
              const title = resolveEntityTitle(
                event,
                `${messages.table.fallbackEvent} ${index + 1}`,
              );
              const meta = readEventMetadata(event);
              const typeMeta = EVENT_TYPE_META[meta.eventType];
              const status = resolveEventStatus(event, referenceTime);
              const statusPill = STATUS_PILL_STYLES[status];
              const countdown = formatEventCountdown(event, referenceTime, locale);
              const duration = formatEventDuration(event, locale);
              const schedule = formatEventScheduleRange(event, locale);
              const deals = readEventRelatedDeals(event);
              const excerpt = formatEventExcerpt(resolveEntityDescription(event));
              const image = resolveEntityImage(event);
              const bounds = resolveEventDateBounds(event);
              const validStart = bounds?.start ?? null;

              return (
                <article
                  key={id}
                  className="flex flex-col justify-between gap-4 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 transition hover:border-[var(--sm-brand-500)] hover:shadow-sm"
                >
                  <div className="flex items-start gap-3.5">
                    {validStart ? (
                      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] py-2 text-center">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)]">
                          {new Intl.DateTimeFormat(getIntlLocale(locale), {
                            month: "short",
                          }).format(validStart)}
                        </span>
                        <span className="sm-numeral text-xl leading-tight font-extrabold text-[var(--sm-text)]">
                          {validStart.getDate()}
                        </span>
                      </div>
                    ) : null}

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-bold ${statusPill.className}`}
                        >
                          {statusLabels[status]}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
                        >
                          {messages.types[meta.eventType]}
                        </span>
                        {duration ? (
                          <span className="sm-numeral rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--sm-text-muted)]">
                            {duration}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-base leading-snug font-bold wrap-anywhere text-[var(--sm-text)]">
                        <button
                          type="button"
                          onClick={() => handleOpenEvent(event)}
                          className="cursor-pointer text-left transition hover:text-[var(--sm-link)] hover:underline"
                        >
                          {title}
                        </button>
                      </h3>

                      {schedule ? (
                        <p className="sm-numeral text-xs font-medium text-[var(--sm-text-secondary)]">
                          {schedule}
                          {status !== "ended" ? (
                            <span className="ml-2 font-semibold text-[var(--sm-link)]">
                              · {countdown}
                            </span>
                          ) : null}
                        </p>
                      ) : null}

                      {excerpt ? (
                        <p className="line-clamp-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
                          {excerpt}
                        </p>
                      ) : null}
                    </div>

                    {image ? (
                      <EntityImage
                        src={image}
                        alt=""
                        className="hidden size-16 shrink-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] object-contain p-1 sm:block"
                      />
                    ) : null}
                  </div>

                  <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sm-border-subtle)] pt-3 text-xs">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--sm-text-muted)]">
                      {meta.organizer ? (
                        <span className="inline-flex items-center gap-1">
                          <TeamOutlined aria-hidden="true" />
                          {meta.organizer}
                        </span>
                      ) : null}
                      {meta.location ? (
                        <span className="inline-flex items-center gap-1">
                          <EnvironmentOutlined aria-hidden="true" />
                          {meta.location}
                        </span>
                      ) : null}
                      {deals.length > 0 ? (
                        <span className="sm-numeral inline-flex items-center gap-1 font-semibold text-[var(--sm-link)]">
                          <TagOutlined aria-hidden="true" />
                          {formatMessage(
                            deals.length === 1 ? messages.dealSingular : messages.dealPlural,
                            { count: deals.length },
                          )}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-3">
                      {meta.website ? (
                        <a
                          href={meta.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[var(--sm-text-secondary)] hover:text-[var(--sm-link)] hover:underline"
                        >
                          {messages.website}
                          <ExportOutlined aria-hidden="true" className="text-[10px]" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleOpenEvent(event)}
                        className="cursor-pointer font-semibold text-[var(--sm-link)] hover:underline"
                      >
                        {messages.detailsArrow}
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div
            role="region"
            aria-label={messages.scheduleTableAria}
            className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
          >
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                    {messages.table.columns.date}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                    {messages.table.columns.event}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                    {messages.typeStatusCol}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                    {messages.table.columns.start}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                    {messages.table.columns.end}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold sm:px-4">
                    {messages.dealsCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sm-border-subtle)]">
                {filteredMonthEvents.map((event, index) => {
                  const id = resolveEntityId(event, `event-${index + 1}`);
                  const title = resolveEntityTitle(
                    event,
                    `${messages.table.fallbackEvent} ${index + 1}`,
                  );
                  const meta = readEventMetadata(event);
                  const typeMeta = EVENT_TYPE_META[meta.eventType];
                  const status = resolveEventStatus(event, referenceTime);
                  const statusPill = STATUS_PILL_STYLES[status];
                  const deals = readEventRelatedDeals(event);
                  const bounds = resolveEventDateBounds(event);
                  const tableDateOpts: Intl.DateTimeFormatOptions = meta.allDay
                    ? { month: "short", day: "numeric", year: "numeric" }
                    : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };

                  return (
                    <tr
                      key={id}
                      className="transition hover:bg-[var(--sm-surface-subtle)]/60"
                    >
                      <td className="sm-numeral px-3 py-3 whitespace-nowrap text-[var(--sm-text-secondary)] sm:px-4">
                        {bounds
                          ? new Intl.DateTimeFormat(locale, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }).format(bounds.start)
                          : messages.table.notAvailable}
                      </td>
                      <td className="px-3 py-3 font-semibold wrap-anywhere sm:px-4">
                        <button
                          type="button"
                          onClick={() => handleOpenEvent(event)}
                          className="cursor-pointer text-left text-[var(--sm-link)] hover:underline"
                        >
                          {title}
                        </button>
                        {meta.organizer || meta.location ? (
                          <p className="mt-0.5 text-xs font-normal text-[var(--sm-text-muted)]">
                            {[meta.organizer, meta.location].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap sm:px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
                          >
                            {messages.types[meta.eventType]}
                          </span>
                          <span
                            className={`inline-flex rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-bold ${statusPill.className}`}
                          >
                            {statusLabels[status]}
                          </span>
                        </div>
                      </td>
                      <td className="sm-numeral px-3 py-3 whitespace-nowrap text-[var(--sm-text-secondary)] sm:px-4">
                        {bounds
                          ? new Intl.DateTimeFormat(locale, tableDateOpts).format(bounds.start)
                          : (formatEventDate(event.start_time, locale) ??
                              messages.table.notAvailable)}
                      </td>
                      <td className="sm-numeral px-3 py-3 whitespace-nowrap text-[var(--sm-text-secondary)] sm:px-4">
                        {bounds
                          ? new Intl.DateTimeFormat(locale, tableDateOpts).format(bounds.end)
                          : (formatEventDate(event.end_time, locale) ??
                              messages.table.notAvailable)}
                      </td>
                      <td className="sm-numeral px-3 py-3 text-right font-semibold whitespace-nowrap text-[var(--sm-text)] sm:px-4">
                        {deals.length > 0 ? deals.length : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <EventInsightsPanel
        monthEvents={currentMonthEvents}
        yearEvents={yearEvents ?? events}
        monthDate={monthDate}
        locale={locale}
        referenceTime={referenceTime}
        selectedType={selectedType}
        onSelectType={setSelectedType}
        onInspectEvent={handleOpenEvent}
        section="yearly"
      />

      <EventDetailDrawer
        event={activeEvent}
        open={Boolean(activeEvent)}
        onClose={handleCloseDrawer}
        locale={locale}
        referenceTime={referenceTime}
      />
    </section>
  );
}
