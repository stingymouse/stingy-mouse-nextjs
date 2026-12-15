import type { SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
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

    const key = start.toISOString().slice(0, 10);
    result[key] = [...(result[key] ?? []), event];
    return result;
  }, {});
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
  const currentMonthEnd = endOfMonth(monthDate);

  return events
    .filter((event) => {
      const start = typeof event.start_time === "string" ? new Date(event.start_time) : null;
      return start && start >= currentMonthStart && start <= currentMonthEnd;
    })
    .sort((left, right) => {
      const leftTime = typeof left.start_time === "string" ? new Date(left.start_time).getTime() : 0;
      const rightTime =
        typeof right.start_time === "string" ? new Date(right.start_time).getTime() : 0;
      return leftTime - rightTime;
    });
}
