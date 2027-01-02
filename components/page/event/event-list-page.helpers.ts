import type { ModernChartOption } from "@/components/charts/modern-chart-surface";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import {
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import { normalizeHttpHref } from "@/lib/utils";

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

type TemporalPlainYearMonthLike = {
  year: number;
  month: number;
};

type TemporalGlobalLike = {
  PlainYearMonth?: {
    from: (value: string) => TemporalPlainYearMonthLike;
  };
};

type IntlDurationFormatLike = {
  format: (duration: Record<string, number>) => string;
};

type IntlWithDurationFormat = typeof Intl & {
  DurationFormat?: new (
    locale?: string,
    options?: { style?: "long" | "short" | "narrow" | "digital" },
  ) => IntlDurationFormatLike;
};

/**
 * Resolves a calendar month token (`YYYY-MM`, `YYYY-MM-DD`, or UTC midnight ISO)
 * into a local 1st-of-month `Date` without timezone drift (preventing viewers
 * west of UTC from shifting `2026-04-01T00:00:00.000Z` back to March 31).
 */
export function parseMonthDateFromIso(value: string): Date {
  const match = value.trim().match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
  if (match) {
    const yearMonthToken = `${match[1]}-${match[2]}`;
    const temporal = (globalThis as { Temporal?: TemporalGlobalLike }).Temporal;
    if (temporal?.PlainYearMonth) {
      try {
        const plainYearMonth = temporal.PlainYearMonth.from(yearMonthToken);
        return new Date(plainYearMonth.year, plainYearMonth.month - 1, 1);
      } catch {
        // Fall through to integer parsing below.
      }
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    if (Number.isInteger(year) && month >= 1 && month <= 12) {
      return new Date(year, month - 1, 1);
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  return new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1);
}

export function formatCalendarDayKey(day: Date) {
  const year = day.getFullYear();
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}

export function startOfGrid(date: Date) {
  const start = startOfMonth(date);
  const day = start.getDay();
  const result = new Date(start);
  result.setDate(result.getDate() - day);
  return result;
}

export function formatMonthPath(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `/event-list/${year}-${month}`;
}

export function formatEventDate(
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

export function buildDayEvents(events: EntityRecord[]) {
  return events.reduce<Record<string, EntityRecord[]>>((result, event) => {
    const start = typeof event.start_time === "string" ? new Date(event.start_time) : null;
    if (!start || Number.isNaN(start.getTime())) {
      return result;
    }

    const key = formatCalendarDayKey(start);
    result[key] = [...(result[key] ?? []), event];
    return result;
  }, {});
}

function parseFloatingLocalDate(value: string): Date | null {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function resolveEventDateBounds(event: EntityRecord): {
  start: Date;
  end: Date;
  allDay: boolean;
} | null {
  if (typeof event.start_time !== "string") {
    return null;
  }

  const allDay = event.allday === true;
  const floating = allDay || event.ignore_timezone === true;
  const start = (floating ? parseFloatingLocalDate(event.start_time) : null) ?? new Date(event.start_time);
  if (Number.isNaN(start.getTime())) {
    return null;
  }

  const rawEndStr = typeof event.end_time === "string" ? event.end_time : null;
  const floatingEnd = rawEndStr && floating ? parseFloatingLocalDate(rawEndStr) : null;
  const parsedEnd = floatingEnd ?? (rawEndStr ? new Date(rawEndStr) : null);

  if (parsedEnd && !Number.isNaN(parsedEnd.getTime()) && parsedEnd.getTime() > start.getTime()) {
    // All-day events stored with midnight exclusive DTEND (e.g. 12-25 -> 12-26T00:00Z)
    // represent inclusive calendar days ending at 23:59:59.999 of the prior day.
    const isExclusiveMidnightEnd =
      allDay &&
      (floatingEnd !== null ||
        (parsedEnd.getHours() === 0 &&
          parsedEnd.getMinutes() === 0 &&
          parsedEnd.getSeconds() === 0 &&
          parsedEnd.getMilliseconds() === 0));
    const end = isExclusiveMidnightEnd
      ? new Date(parsedEnd.getTime() - 1)
      : parsedEnd;
    return { start, end, allDay };
  }

  if (allDay) {
    const endOfDay = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate(),
      23,
      59,
      59,
      999,
    );
    return { start, end: endOfDay, allDay };
  }

  return { start, end: start, allDay };
}

export function buildDayEventSpans(events: EntityRecord[], calendarDays: Date[]) {
  if (!calendarDays.length) {
    return {} as Record<string, EntityRecord[]>;
  }

  const gridStart = new Date(
    calendarDays[0].getFullYear(),
    calendarDays[0].getMonth(),
    calendarDays[0].getDate(),
    0,
    0,
    0,
    0,
  );
  const lastDay = calendarDays[calendarDays.length - 1];
  const gridEnd = new Date(
    lastDay.getFullYear(),
    lastDay.getMonth(),
    lastDay.getDate(),
    23,
    59,
    59,
    999,
  );

  const map: Record<string, EntityRecord[]> = {};

  for (const event of events) {
    const bounds = resolveEventDateBounds(event);
    if (!bounds) {
      continue;
    }

    const { start, end } = bounds;
    if (end.getTime() < gridStart.getTime() || start.getTime() > gridEnd.getTime()) {
      continue;
    }

    const clampedStart = new Date(
      Math.max(
        new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime(),
        gridStart.getTime(),
      ),
    );
    const clampedEnd = new Date(
      Math.min(
        new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime(),
        new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate()).getTime(),
      ),
    );

    const cursor = new Date(clampedStart);
    let guard = 0;
    while (cursor.getTime() <= clampedEnd.getTime() && guard < 42) {
      const key = formatCalendarDayKey(cursor);
      const list = map[key] ?? [];
      const eventId = resolveEntityId(event, "");
      if (!eventId || !list.some((existing) => resolveEntityId(existing, "") === eventId)) {
        map[key] = [...list, event];
      }
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }
  }

  return map;
}

export function buildCalendarDays(monthDate: Date) {
  const first = startOfGrid(monthDate);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(first);
    day.setDate(first.getDate() + index);
    return day;
  });
}

export function isSameCalendarDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function readEventUser(event: EntityRecord | null) {
  return event && typeof event.User === "object" && event.User
    ? (event.User as Record<string, unknown>)
    : null;
}

export type EventRelatedDeal = {
  id: string;
  title: string;
  itemId: string | null;
  itemName: string | null;
};

function readDealItem(record: Record<string, unknown>) {
  const item =
    typeof record.Item === "object" && record.Item
      ? (record.Item as Record<string, unknown>)
      : null;
  const itemId = typeof item?.pkey === "string" && item.pkey.trim() ? item.pkey.trim() : null;
  const itemName = typeof item?.name === "string" && item.name.trim() ? item.name.trim() : null;
  return { itemId, itemName };
}

export function readEventRelatedDeals(event: EntityRecord | null): EventRelatedDeal[] {
  const news = Array.isArray((event as Record<string, unknown> | null)?.News)
    ? ((event as Record<string, unknown>).News as unknown[])
    : [];

  return news
    .map((entry): EventRelatedDeal | null => {
      if (typeof entry !== "object" || !entry) {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const id = typeof record.pkey === "string" ? record.pkey.trim() : "";
      const title = typeof record.title === "string" ? record.title.trim() : "";
      if (!id || !title) {
        return null;
      }

      const { itemId, itemName } = readDealItem(record);
      return { id, title, itemId, itemName };
    })
    .filter((deal): deal is EventRelatedDeal => Boolean(deal));
}

export function buildCurrentMonthEvents(events: EntityRecord[], monthDate: Date) {
  const currentMonthStart = startOfMonth(monthDate);
  const nextMonthStart = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    1,
  );

  return events
    .filter((event) => {
      const bounds = resolveEventDateBounds(event);
      if (!bounds) {
        return false;
      }

      // Include events that start in this month OR overlap into this month.
      return bounds.start < nextMonthStart && bounds.end >= currentMonthStart;
    })
    .sort((left, right) => {
      const leftTime = resolveEventDateBounds(left)?.start.getTime() ?? 0;
      const rightTime = resolveEventDateBounds(right)?.start.getTime() ?? 0;
      return leftTime - rightTime;
    });
}

export type EventCategoryType =
  | "sale"
  | "launch"
  | "holiday"
  | "promotion"
  | "public"
  | "observance"
  | "bank"
  | "optional"
  | "other";

export const EVENT_TYPE_META: Record<
  EventCategoryType,
  { label: string; color: string; badgeClass: string; calendarPillClass: string }
> = {
  sale: {
    label: "Sale",
    color: "#1f7374",
    badgeClass:
      "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]",
    calendarPillClass:
      "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-text)] hover:border-[var(--sm-primary)]",
  },
  launch: {
    label: "Launch",
    color: "#0284c7",
    badgeClass:
      "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
    calendarPillClass:
      "border-sky-300/60 bg-sky-50 text-sky-950 hover:border-sky-500 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-100",
  },
  holiday: {
    label: "Holiday",
    color: "#b45309",
    badgeClass:
      "border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-200",
    calendarPillClass:
      "border-amber-300/70 bg-amber-50 text-amber-950 hover:border-amber-500 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-100",
  },
  promotion: {
    label: "Promotion",
    color: "#0f766e",
    badgeClass:
      "border-emerald-300/70 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-200",
    calendarPillClass:
      "border-emerald-300/70 bg-emerald-50 text-emerald-950 hover:border-emerald-500 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-100",
  },
  public: {
    label: "Public Holiday",
    color: "#d97706",
    badgeClass:
      "border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-200",
    calendarPillClass:
      "border-amber-300/70 bg-amber-50 text-amber-950 hover:border-amber-500 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-100",
  },
  observance: {
    label: "Observance",
    color: "#7c3aed",
    badgeClass:
      "border-violet-300/70 bg-violet-50 text-violet-900 dark:border-violet-500/40 dark:bg-violet-950/60 dark:text-violet-200",
    calendarPillClass:
      "border-violet-300/70 bg-violet-50 text-violet-950 hover:border-violet-500 dark:border-violet-500/40 dark:bg-violet-950/60 dark:text-violet-100",
  },
  bank: {
    label: "Bank Holiday",
    color: "#0369a1",
    badgeClass:
      "border-sky-300/60 bg-sky-50 text-sky-900 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
    calendarPillClass:
      "border-sky-300/60 bg-sky-50 text-sky-950 hover:border-sky-500 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-100",
  },
  optional: {
    label: "Optional",
    color: "#0891b2",
    badgeClass:
      "border-cyan-300/70 bg-cyan-50 text-cyan-900 dark:border-cyan-500/40 dark:bg-cyan-950/60 dark:text-cyan-200",
    calendarPillClass:
      "border-cyan-300/70 bg-cyan-50 text-cyan-950 hover:border-cyan-500 dark:border-cyan-500/40 dark:bg-cyan-950/60 dark:text-cyan-100",
  },
  other: {
    label: "Other",
    color: "#64748b",
    badgeClass:
      "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)]",
    calendarPillClass:
      "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text)] hover:border-[var(--sm-border-strong)]",
  },
};

export function readEventType(event: EntityRecord | null): EventCategoryType {
  const raw =
    event && typeof event.event_type === "string"
      ? event.event_type.trim().toLowerCase()
      : "";

  if (
    raw === "sale" ||
    raw === "launch" ||
    raw === "holiday" ||
    raw === "promotion" ||
    raw === "public" ||
    raw === "observance" ||
    raw === "bank" ||
    raw === "optional"
  ) {
    return raw;
  }

  return "other";
}

export function readEventMetadata(event: EntityRecord | null) {
  const readTrimmed = (key: string) => {
    const val = event?.[key];
    return typeof val === "string" && val.trim() ? val.trim() : null;
  };

  const website = normalizeHttpHref(readTrimmed("website"));
  let websiteHost: string | null = null;
  if (website) {
    try {
      websiteHost = new URL(website).hostname.replace(/^www\./i, "");
    } catch {
      websiteHost = null;
    }
  }

  return {
    eventType: readEventType(event),
    location: readTrimmed("location"),
    organizer: readTrimmed("organizer"),
    website,
    websiteHost,
    allDay: event?.allday === true,
    timezone: readTrimmed("tz"),
    ignoreTimezone: event?.ignore_timezone === true,
    expired: event?.expired === true,
  };
}

export type EventLifecycleStatus = "live" | "upcoming" | "ended";

export function resolveEventStatus(
  event: EntityRecord,
  referenceTime: number,
): EventLifecycleStatus {
  if (event.expired === true) {
    return "ended";
  }

  const bounds = resolveEventDateBounds(event);
  if (!bounds) {
    return "upcoming";
  }

  const startMs = bounds.start.getTime();
  const effectiveEndMs =
    bounds.end.getTime() > startMs
      ? bounds.end.getTime()
      : startMs + 60 * 60 * 1000;

  if (referenceTime < startMs) {
    return "upcoming";
  }

  if (referenceTime <= effectiveEndMs) {
    return "live";
  }

  return "ended";
}

function formatDurationParts(
  parts: { days?: number; hours?: number; minutes?: number },
  locale: SupportedLocale,
) {
  const intlWithDuration = Intl as IntlWithDurationFormat;
  if (typeof intlWithDuration.DurationFormat === "function") {
    try {
      const formatter = new intlWithDuration.DurationFormat(getIntlLocale(locale), {
        style: "short",
      });
      return formatter.format(parts);
    } catch {
      // Fall through to simple English fallback below.
    }
  }

  const chunks: string[] = [];
  if (parts.days) chunks.push(`${parts.days}d`);
  if (parts.hours) chunks.push(`${parts.hours}h`);
  if (parts.minutes && !parts.days) chunks.push(`${parts.minutes}m`);
  return chunks.join(" ") || "0m";
}

export function getEventDurationMs(event: EntityRecord) {
  const startMs =
    typeof event.start_time === "string" ? Date.parse(event.start_time) : Number.NaN;
  const endMs =
    typeof event.end_time === "string" ? Date.parse(event.end_time) : Number.NaN;

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return event.allday === true ? 24 * 60 * 60 * 1000 : 0;
  }

  return endMs - startMs;
}

export function formatEventDuration(event: EntityRecord, locale: SupportedLocale) {
  const bounds = resolveEventDateBounds(event);
  if (!bounds) {
    return null;
  }

  const eventsCopy = getAppMessages(locale).eventsPage;

  if (bounds.allDay) {
    if (isSameCalendarDay(bounds.start, bounds.end)) {
      return eventsCopy.allDay;
    }
    const daySpan = Math.max(
      Math.round((bounds.end.getTime() - bounds.start.getTime()) / (24 * 60 * 60 * 1000)),
      1,
    );
    return formatDurationParts({ days: daySpan }, locale);
  }

  const diffMs = bounds.end.getTime() - bounds.start.getTime();
  if (diffMs <= 0) {
    return null;
  }

  const diffMinutes = Math.max(Math.round(diffMs / 60000), 1);
  const days = Math.floor(diffMinutes / (60 * 24));
  const hours = Math.floor((diffMinutes % (60 * 24)) / 60);
  const minutes = diffMinutes % 60;

  if (days >= 1) {
    return formatDurationParts(hours === 0 ? { days } : { days, hours }, locale);
  }

  if (hours >= 1) {
    return formatDurationParts(minutes > 0 ? { hours, minutes } : { hours }, locale);
  }

  return formatDurationParts({ minutes }, locale);
}

export function formatEventCountdown(
  event: EntityRecord,
  referenceTime: number,
  locale: SupportedLocale,
) {
  const eventsCopy = getAppMessages(locale).eventsPage;
  const status = resolveEventStatus(event, referenceTime);
  const bounds = resolveEventDateBounds(event);

  if (status === "ended") {
    return eventsCopy.statusEnded;
  }

  if (!bounds) {
    return status === "live" ? eventsCopy.happeningNow : eventsCopy.scheduled;
  }

  const targetMs = status === "upcoming" ? bounds.start.getTime() : bounds.end.getTime();
  if (!Number.isFinite(targetMs) || targetMs <= referenceTime) {
    return status === "live" ? eventsCopy.happeningNow : eventsCopy.scheduled;
  }

  const diffMinutes = Math.max(Math.round((targetMs - referenceTime) / 60000), 1);
  const days = Math.floor(diffMinutes / (60 * 24));
  const hours = Math.floor((diffMinutes % (60 * 24)) / 60);
  const minutes = diffMinutes % 60;

  const span =
    days >= 1
      ? formatDurationParts({ days, ...(days < 3 && hours > 0 ? { hours } : {}) }, locale)
      : hours >= 1
        ? formatDurationParts({ hours, ...(minutes > 0 ? { minutes } : {}) }, locale)
        : formatDurationParts({ minutes }, locale);

  return formatMessage(
    status === "upcoming" ? eventsCopy.startsIn : eventsCopy.endsIn,
    { span },
  );
}

export function formatEventScheduleRange(event: EntityRecord, locale: SupportedLocale) {
  const bounds = resolveEventDateBounds(event);
  if (!bounds) {
    return null;
  }

  const eventsCopy = getAppMessages(locale).eventsPage;
  const dateOptions: Intl.DateTimeFormatOptions = bounds.allDay
    ? { month: "short", day: "numeric", year: "numeric" }
    : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };

  const formatter = new Intl.DateTimeFormat(locale, dateOptions);
  const startLabel = formatter.format(bounds.start);
  const endLabel = formatter.format(bounds.end);

  if (bounds.allDay && isSameCalendarDay(bounds.start, bounds.end)) {
    return formatMessage(eventsCopy.allDayRange, { date: startLabel });
  }

  if (bounds.end.getTime() <= bounds.start.getTime() || startLabel === endLabel) {
    return bounds.allDay
      ? formatMessage(eventsCopy.allDayRange, { date: startLabel })
      : startLabel;
  }

  return `${startLabel} – ${endLabel}`;
}

function stripMarkdownLinksAndImages(input: string): string {
  let result = "";
  let cursor = 0;

  while (cursor < input.length) {
    const bracketIndex = input.indexOf("[", cursor);
    if (bracketIndex === -1) {
      result += input.slice(cursor);
      break;
    }

    const closeBracket = input.indexOf("]", bracketIndex + 1);
    if (closeBracket === -1) {
      result += input.slice(cursor);
      break;
    }

    if (input[closeBracket + 1] !== "(") {
      result += input.slice(cursor, bracketIndex + 1);
      cursor = bracketIndex + 1;
      continue;
    }

    const closeParen = input.indexOf(")", closeBracket + 2);
    if (closeParen === -1) {
      result += input.slice(cursor);
      break;
    }

    const isImage = bracketIndex > cursor && input[bracketIndex - 1] === "!";
    const tokenStart = isImage ? bracketIndex - 1 : bracketIndex;
    result += input.slice(cursor, tokenStart);
    result += isImage ? " " : input.slice(bracketIndex + 1, closeBracket);
    cursor = closeParen + 1;
  }

  return result;
}

export function stripMarkdownToPlainText(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  return stripMarkdownLinksAndImages(value)
    .split("\n")
    .map((line) => line.trimStart().replace(/^[-*+][ \t]+/, ""))
    .join(" ")
    .replace(/[#>*_`~]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type MonthlyEventStat = {
  monthIndex: number;
  shortLabel: string;
  href: string;
  count: number;
};

export function buildMonthlyEventActivity(
  yearEvents: EntityRecord[],
  year: number,
  locale: SupportedLocale,
): { months: MonthlyEventStat[]; chartOption: ModernChartOption | null } {
  const formatter = new Intl.DateTimeFormat(getIntlLocale(locale), { month: "short" });
  const counts = Array.from({ length: 12 }, () => 0);

  for (const event of yearEvents) {
    const bounds = resolveEventDateBounds(event);
    if (!bounds) {
      continue;
    }

    for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
      const monthStart = new Date(year, monthIndex, 1);
      const nextMonthStart = new Date(year, monthIndex + 1, 1);
      if (bounds.start < nextMonthStart && bounds.end >= monthStart) {
        counts[monthIndex] += 1;
      }
    }
  }

  const months: MonthlyEventStat[] = counts.map((count, monthIndex) => ({
    monthIndex,
    shortLabel: formatter.format(new Date(year, monthIndex, 1)),
    href: `/event-list/${year}-${String(monthIndex + 1).padStart(2, "0")}`,
    count,
  }));

  const eventsCopy = getAppMessages(locale).eventsPage;
  const hasAny = counts.some((count) => count > 0);
  const chartOption: ModernChartOption | null = hasAny
    ? {
        chart: "bar",
        indexBy: "month",
        keys: ["events"],
        yTitle: eventsCopy.eventsAxis,
        data: months.map((entry) => ({
          month: entry.shortLabel,
          events: entry.count,
        })),
      }
    : null;

  return { months, chartOption };
}

export function buildEventTypeBreakdown(
  events: EntityRecord[],
  locale: SupportedLocale = "en",
): {
  counts: Array<{ type: EventCategoryType; label: string; count: number; color: string }>;
  chartOption: ModernChartOption | null;
} {
  const typeLabels = getAppMessages(locale).eventsPage.types;
  const tally = new Map<EventCategoryType, number>();
  for (const event of events) {
    const type = readEventType(event);
    tally.set(type, (tally.get(type) ?? 0) + 1);
  }

  const counts = (Object.keys(EVENT_TYPE_META) as EventCategoryType[])
    .map((type) => ({
      type,
      label: typeLabels[type] ?? EVENT_TYPE_META[type].label,
      count: tally.get(type) ?? 0,
      color: EVENT_TYPE_META[type].color,
    }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) => right.count - left.count);

  const chartOption: ModernChartOption | null = counts.length
    ? {
        chart: "pie",
        innerRadius: 0.52,
        enableArcLinkLabels: false,
        enableArcLabels: true,
        enableLegend: false,
        data: counts.map((entry) => ({
          id: entry.type,
          label: entry.label,
          value: entry.count,
          color: entry.color,
        })),
      }
    : null;

  return { counts, chartOption };
}

export function findNextEvents(
  events: EntityRecord[],
  referenceTime: number,
  limit = 3,
): Array<{ event: EntityRecord; status: "live" | "upcoming" }> {
  const seen = new Set<string>();
  const live: EntityRecord[] = [];
  const upcoming: EntityRecord[] = [];

  for (const event of events) {
    const id = resolveEntityId(event, "");
    if (id) {
      if (seen.has(id)) {
        continue;
      }
      seen.add(id);
    }

    const status = resolveEventStatus(event, referenceTime);
    if (status === "live") {
      live.push(event);
    } else if (status === "upcoming") {
      upcoming.push(event);
    }
  }

  live.sort((left, right) => {
    const leftEnd = resolveEventDateBounds(left)?.end.getTime() ?? Number.MAX_SAFE_INTEGER;
    const rightEnd = resolveEventDateBounds(right)?.end.getTime() ?? Number.MAX_SAFE_INTEGER;
    return leftEnd - rightEnd;
  });

  upcoming.sort((left, right) => {
    const leftStart = resolveEventDateBounds(left)?.start.getTime() ?? Number.MAX_SAFE_INTEGER;
    const rightStart = resolveEventDateBounds(right)?.start.getTime() ?? Number.MAX_SAFE_INTEGER;
    return leftStart - rightStart;
  });

  return [
    ...live.map((event) => ({ event, status: "live" as const })),
    ...upcoming.map((event) => ({ event, status: "upcoming" as const })),
  ].slice(0, limit);
}

export function findSpotlightEvent(
  events: EntityRecord[],
  referenceTime: number,
): { event: EntityRecord; status: "live" | "upcoming" } | null {
  const live: EntityRecord[] = [];
  const upcoming: EntityRecord[] = [];

  for (const event of events) {
    const status = resolveEventStatus(event, referenceTime);
    if (status === "live") {
      live.push(event);
    } else if (status === "upcoming") {
      upcoming.push(event);
    }
  }

  if (live.length > 0) {
    live.sort((left, right) => {
      const leftEnd = resolveEventDateBounds(left)?.end.getTime() ?? Number.MAX_SAFE_INTEGER;
      const rightEnd = resolveEventDateBounds(right)?.end.getTime() ?? Number.MAX_SAFE_INTEGER;
      return leftEnd - rightEnd;
    });
    return { event: live[0], status: "live" };
  }

  if (upcoming.length > 0) {
    upcoming.sort((left, right) => {
      const leftStart = resolveEventDateBounds(left)?.start.getTime() ?? Number.MAX_SAFE_INTEGER;
      const rightStart = resolveEventDateBounds(right)?.start.getTime() ?? Number.MAX_SAFE_INTEGER;
      return leftStart - rightStart;
    });
    return { event: upcoming[0], status: "upcoming" };
  }

  return null;
}

function formatUtcCalendarTimestamp(date: Date, allDay: boolean) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const y = date.getUTCFullYear();
  const m = pad(date.getUTCMonth() + 1);
  const d = pad(date.getUTCDate());
  if (allDay) {
    return `${y}${m}${d}`;
  }
  const hh = pad(date.getUTCHours());
  const mm = pad(date.getUTCMinutes());
  const ss = pad(date.getUTCSeconds());
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function resolveCalendarExportBounds(event: EntityRecord) {
  const start = typeof event.start_time === "string" ? new Date(event.start_time) : null;
  if (!start || Number.isNaN(start.getTime())) {
    return null;
  }

  const allDay = event.allday === true;
  const rawEnd = typeof event.end_time === "string" ? new Date(event.end_time) : null;
  let end: Date;
  if (rawEnd && !Number.isNaN(rawEnd.getTime()) && rawEnd.getTime() > start.getTime()) {
    const isUtcMidnight =
      rawEnd.getUTCHours() === 0 &&
      rawEnd.getUTCMinutes() === 0 &&
      rawEnd.getUTCSeconds() === 0 &&
      rawEnd.getUTCMilliseconds() === 0;
    end = allDay && !isUtcMidnight ? new Date(rawEnd.getTime() + 24 * 60 * 60 * 1000) : rawEnd;
  } else {
    end = new Date(start.getTime() + (allDay ? 24 : 1) * 60 * 60 * 1000);
  }

  return { start, end, allDay };
}

export function buildGoogleCalendarUrl(event: EntityRecord) {
  const bounds = resolveCalendarExportBounds(event);
  if (!bounds) {
    return null;
  }

  const title = resolveEntityTitle(event, "Event");
  const meta = readEventMetadata(event);
  const details = stripMarkdownToPlainText(resolveEntityDescription(event));
  const dates = `${formatUtcCalendarTimestamp(bounds.start, bounds.allDay)}/${formatUtcCalendarTimestamp(bounds.end, bounds.allDay)}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
  });
  if (details) {
    params.set("details", details.slice(0, 600));
  }
  if (meta.location) {
    params.set("location", meta.location);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildEventIcsContent(event: EntityRecord) {
  const bounds = resolveCalendarExportBounds(event);
  if (!bounds) {
    return null;
  }

  const id = resolveEntityId(event, "event");
  const title = resolveEntityTitle(event, "Event");
  const meta = readEventMetadata(event);
  const details = stripMarkdownToPlainText(resolveEntityDescription(event));
  const dtStamp = formatUtcCalendarTimestamp(new Date(), false);
  const startLine = bounds.allDay
    ? `DTSTART;VALUE=DATE:${formatUtcCalendarTimestamp(bounds.start, true)}`
    : `DTSTART:${formatUtcCalendarTimestamp(bounds.start, false)}`;
  const endLine = bounds.allDay
    ? `DTEND;VALUE=DATE:${formatUtcCalendarTimestamp(bounds.end, true)}`
    : `DTEND:${formatUtcCalendarTimestamp(bounds.end, false)}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StingyMouse//Events//EN",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(id)}@stingymouse.com`,
    `DTSTAMP:${dtStamp}`,
    startLine,
    endLine,
    `SUMMARY:${escapeIcsText(title)}`,
  ];

  if (details) {
    lines.push(`DESCRIPTION:${escapeIcsText(details.slice(0, 1000))}`);
  }
  if (meta.location) {
    lines.push(`LOCATION:${escapeIcsText(meta.location)}`);
  }
  if (meta.website) {
    lines.push(`URL:${meta.website}`);
  }

  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Converts raw holiday recurrence rule strings (e.g. "01-01 and if sunday then next monday...",
 * "02-14", "3rd monday in January") into clean, human-readable schedule descriptions while
 * leaving normal prose excerpts untouched.
 */
export function formatEventExcerpt(raw: string | null | undefined): string {
  const plain = stripMarkdownToPlainText(raw).trim();
  if (!plain) {
    return "";
  }

  // Exact "MM-DD" or "MM-DD and if ..."
  const mmddPrefix = /^(\d{2})-(\d{2})(?:\s+(.*))?$/.exec(plain);
  if (mmddPrefix) {
    const monthIdx = Number(mmddPrefix[1]) - 1;
    const dayNum = Number(mmddPrefix[2]);
    const monthName = MONTH_SHORT_NAMES[monthIdx];
    if (monthName && dayNum >= 1 && dayNum <= 31) {
      const rest = (mmddPrefix[3] ?? "").toLowerCase();
      if (!rest) {
        return `Annual · ${monthName} ${dayNum}`;
      }
      if (rest.includes("sunday") || rest.includes("saturday") || rest.includes("if ")) {
        return `Annual · ${monthName} ${dayNum} (weekday observed)`;
      }
    }
  }

  // "Nth weekday in Month" (e.g. "3rd monday in January")
  const nthMatch =
    /^(\d+(?:st|nd|rd|th)|last)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+in\s+([a-z]+)$/i.exec(
      plain,
    );
  if (nthMatch) {
    const ord = nthMatch[1].toLowerCase() === "last" ? "Last" : nthMatch[1];
    const day = nthMatch[2][0].toUpperCase() + nthMatch[2].slice(1).toLowerCase();
    const month = nthMatch[3][0].toUpperCase() + nthMatch[3].slice(1).toLowerCase();
    return `Annual · ${ord} ${day} in ${month}`;
  }

  return plain;
}
