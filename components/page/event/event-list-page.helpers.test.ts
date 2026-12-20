import { describe, expect, it } from "vitest";

import {
  buildCalendarDays,
  buildCurrentMonthEvents,
  buildDayEvents,
  formatCalendarDayKey,
  formatEventDate,
  formatMonthPath,
  isSameCalendarDay,
  parseMonthDateFromIso,
  readEventRelatedDeals,
  readEventUser,
  startOfGrid,
} from "./event-list-page.helpers";

describe("event-list-page helpers", () => {
  it("builds month navigation and calendar grid boundaries", () => {
    const monthDate = new Date("2026-05-15T12:00:00.000Z");

    expect(formatMonthPath(monthDate)).toBe("/event-list/2026-05");
    expect(startOfGrid(monthDate).toISOString().slice(0, 10)).toBe("2026-04-26");

    const days = buildCalendarDays(monthDate);
    expect(days).toHaveLength(42);
    expect(days[0]?.toISOString().slice(0, 10)).toBe("2026-04-26");
    expect(days[41]?.toISOString().slice(0, 10)).toBe("2026-06-06");
  });

  it("groups events by local start day and ignores invalid dates", () => {
    const morning = new Date(2026, 4, 3, 9, 0, 0).toISOString();
    const lateEvening = new Date(2026, 4, 3, 23, 30, 0).toISOString();
    expect(
      buildDayEvents([
        { pkey: "event-1", start_time: morning },
        { pkey: "event-2", start_time: lateEvening },
        { pkey: "event-3", start_time: "invalid" },
      ]),
    ).toEqual({
      "2026-05-03": [
        { pkey: "event-1", start_time: morning },
        { pkey: "event-2", start_time: lateEvening },
      ],
    });
  });

  it("filters current-month events including the last day and sorts them by start time", () => {
    const events = buildCurrentMonthEvents(
      [
        { pkey: "event-3", start_time: new Date(2026, 4, 20, 8, 0, 0).toISOString() },
        { pkey: "event-last-day", start_time: new Date(2026, 4, 31, 18, 30, 0).toISOString() },
        { pkey: "event-1", start_time: new Date(2026, 4, 2, 8, 0, 0).toISOString() },
        { pkey: "event-2", start_time: new Date(2026, 3, 30, 23, 59, 59).toISOString() },
        { pkey: "event-4", start_time: new Date(2026, 4, 2, 6, 0, 0).toISOString() },
        { pkey: "event-5", start_time: new Date(2026, 5, 1, 0, 0, 0).toISOString() },
      ],
      new Date(2026, 4, 15, 12, 0, 0),
    );

    expect(events.map((event) => event.pkey)).toEqual([
      "event-4",
      "event-1",
      "event-3",
      "event-last-day",
    ]);
  });

  it("formats event timestamps and reads nested event users", () => {
    expect(formatEventDate("2026-05-21T15:30:00.000Z", "en")).toMatch(/May/);
    expect(formatEventDate("invalid", "en")).toBeNull();
    expect(
      isSameCalendarDay(
        new Date(2026, 4, 21, 0, 0, 0),
        new Date(2026, 4, 21, 23, 59, 59),
      ),
    ).toBe(true);
    expect(
      readEventUser({
        User: {
          pkey: "user-1",
          name: "Alice",
        },
      }),
    ).toEqual({
      pkey: "user-1",
      name: "Alice",
    });
  });

  it("normalizes linked news with item info and skips invalid entries", () => {
    expect(
      readEventRelatedDeals({
        News: [
          { pkey: " news-1 ", title: " TV Deal ", Item: { pkey: "item-1", name: " TV " } },
          { pkey: "", title: "Bad" },
          { title: "No id" },
          "junk",
          { pkey: "news-2", title: "No item" },
        ],
      }),
    ).toEqual([
      { id: "news-1", title: "TV Deal", itemId: "item-1", itemName: "TV" },
      { id: "news-2", title: "No item", itemId: null, itemName: null },
    ]);
  });

  it("returns an empty list for missing or malformed News payloads", () => {
    expect(readEventRelatedDeals(null)).toEqual([]);
    expect(readEventRelatedDeals({ News: "nope" })).toEqual([]);
    expect(readEventRelatedDeals({})).toEqual([]);
  });

  it("parses calendar month tokens without timezone drift and formats local day keys", () => {
    const april = parseMonthDateFromIso("2026-04-01T00:00:00.000Z");
    expect(april.getFullYear()).toBe(2026);
    expect(april.getMonth()).toBe(3);
    expect(april.getDate()).toBe(1);
    expect(formatCalendarDayKey(april)).toBe("2026-04-01");

    const fromToken = parseMonthDateFromIso("2026-11");
    expect(formatCalendarDayKey(fromToken)).toBe("2026-11-01");

    const fallback = parseMonthDateFromIso("not-a-date");
    const now = new Date();
    expect(fallback.getFullYear()).toBe(now.getFullYear());
    expect(fallback.getMonth()).toBe(now.getMonth());
    expect(fallback.getDate()).toBe(1);
  });

  it("uses Temporal.PlainYearMonth when available and falls back cleanly on parse error", () => {
    const originalTemporal = (globalThis as { Temporal?: unknown }).Temporal;
    try {
      (globalThis as { Temporal?: unknown }).Temporal = {
        PlainYearMonth: {
          from: () => ({ year: 2027, month: 2 }),
        },
      };
      const feb = parseMonthDateFromIso("2027-02-01");
      expect(formatCalendarDayKey(feb)).toBe("2027-02-01");

      (globalThis as { Temporal?: unknown }).Temporal = {
        PlainYearMonth: {
          from: () => {
            throw new RangeError("invalid");
          },
        },
      };
      const dec = parseMonthDateFromIso("2026-12-01");
      expect(formatCalendarDayKey(dec)).toBe("2026-12-01");
    } finally {
      (globalThis as { Temporal?: unknown }).Temporal = originalTemporal;
    }
  });
});
