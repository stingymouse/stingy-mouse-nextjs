import { describe, expect, it } from "vitest";

import {
  buildCalendarDays,
  buildCurrentMonthEvents,
  buildDayEvents,
  buildDayEventSpans,
  buildEventIcsContent,
  buildEventTypeBreakdown,
  buildGoogleCalendarUrl,
  buildMonthlyEventActivity,
  findSpotlightEvent,
  formatCalendarDayKey,
  formatEventCountdown,
  formatEventDate,
  formatEventDuration,
  formatEventExcerpt,
  formatEventScheduleRange,
  formatMonthPath,
  getEventDurationMs,
  isSameCalendarDay,
  parseMonthDateFromIso,
  readEventMetadata,
  readEventRelatedDeals,
  readEventType,
  readEventUser,
  resolveEventStatus,
  startOfGrid,
  stripMarkdownToPlainText,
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

  it("spans multi-day events across calendar grid cells and handles empty/out-of-range inputs", () => {
    const monthDate = new Date(2026, 4, 15, 12, 0, 0);
    const days = buildCalendarDays(monthDate);
    expect(buildDayEventSpans([], [])).toEqual({});

    const spans = buildDayEventSpans(
      [
        {
          pkey: "multi-1",
          start_time: new Date(2026, 4, 10, 9, 0, 0).toISOString(),
          end_time: new Date(2026, 4, 12, 18, 0, 0).toISOString(),
        },
        {
          pkey: "out-of-range",
          start_time: new Date(2026, 8, 1, 9, 0, 0).toISOString(),
        },
        {
          pkey: "invalid",
          start_time: "bad-date",
        },
      ],
      days,
    );

    expect(Object.keys(spans)).toEqual(["2026-05-10", "2026-05-11", "2026-05-12"]);
    expect(spans["2026-05-11"]?.[0]?.pkey).toBe("multi-1");

    // Overlapping event from previous month is included in buildCurrentMonthEvents
    const overlapping = buildCurrentMonthEvents(
      [
        {
          pkey: "carry-over",
          start_time: new Date(2026, 3, 29, 9, 0, 0).toISOString(),
          end_time: new Date(2026, 4, 2, 17, 0, 0).toISOString(),
        },
      ],
      monthDate,
    );
    expect(overlapping.map((e) => e.pkey)).toEqual(["carry-over"]);
  });

  it("normalizes event type, metadata, lifecycle status, durations, and countdowns", () => {
    expect(readEventType({ event_type: "  SALE " })).toBe("sale");
    expect(readEventType({ event_type: "unknown" })).toBe("other");
    expect(readEventType(null)).toBe("other");

    expect(
      readEventMetadata({
        event_type: "launch",
        location: " Seattle ",
        organizer: " Acme ",
        website: "https://www.acme.example.com/events",
        allday: true,
        tz: "America/Los_Angeles",
        ignore_timezone: false,
        expired: false,
      }),
    ).toEqual({
      eventType: "launch",
      location: "Seattle",
      organizer: "Acme",
      website: "https://www.acme.example.com/events",
      websiteHost: "acme.example.com",
      allDay: true,
      timezone: "America/Los_Angeles",
      ignoreTimezone: false,
      expired: false,
    });

    const ref = new Date("2026-05-15T12:00:00.000Z").getTime();
    const liveEvent = {
      pkey: "ev-live",
      start_time: "2026-05-14T12:00:00.000Z",
      end_time: "2026-05-16T15:00:00.000Z",
    };
    const upcomingEvent = {
      pkey: "ev-up",
      start_time: "2026-05-15T14:30:00.000Z",
      end_time: "2026-05-15T16:00:00.000Z",
    };
    const endedEvent = {
      pkey: "ev-ended",
      start_time: "2026-05-01T10:00:00.000Z",
      end_time: "2026-05-01T12:00:00.000Z",
    };

    expect(resolveEventStatus(liveEvent, ref)).toBe("live");
    expect(resolveEventStatus(upcomingEvent, ref)).toBe("upcoming");
    expect(resolveEventStatus(endedEvent, ref)).toBe("ended");
    expect(resolveEventStatus({ expired: true }, ref)).toBe("ended");
    expect(resolveEventStatus({}, ref)).toBe("upcoming");

    expect(getEventDurationMs(upcomingEvent)).toBe(90 * 60 * 1000);
    expect(getEventDurationMs({ allday: true })).toBe(24 * 60 * 60 * 1000);
    expect(getEventDurationMs({})).toBe(0);

    expect(formatEventDuration(liveEvent, "en")).toMatch(/2/);
    expect(formatEventDuration(upcomingEvent, "en")).toMatch(/1/);
    expect(formatEventDuration({ start_time: "2026-05-15T10:00:00.000Z", allday: true }, "en")).toBe(
      "All day",
    );
    expect(formatEventDuration({}, "en")).toBeNull();

    expect(formatEventCountdown(liveEvent, ref, "en")).toMatch(/^Ends in /);
    expect(formatEventCountdown(upcomingEvent, ref, "en")).toMatch(/^Starts in /);
    expect(formatEventCountdown(endedEvent, ref, "en")).toBe("Ended");
    expect(formatEventCountdown({}, ref, "en")).toBe("Scheduled");

    // Verify fallback path when Intl.DurationFormat is unavailable
    const intlRecord = Intl as unknown as { DurationFormat?: unknown };
    const originalDurationFormat = intlRecord.DurationFormat;
    try {
      intlRecord.DurationFormat = undefined;
      expect(formatEventCountdown(upcomingEvent, ref, "en")).toBe("Starts in 2h 30m");
      expect(formatEventDuration(liveEvent, "en")).toBe("2d 3h");
    } finally {
      intlRecord.DurationFormat = originalDurationFormat;
    }

    expect(formatEventScheduleRange(liveEvent, "en")).toMatch(/–/);
    expect(
      formatEventScheduleRange({ start_time: "2026-05-15T00:00:00.000Z", allday: true }, "en"),
    ).toMatch(/All day/);
    expect(formatEventScheduleRange({}, "en")).toBeNull();
    expect(stripMarkdownToPlainText("![img](a.png) **Big** [Sale](https://x.com) #1")).toBe(
      "Big Sale 1",
    );
    expect(
      stripMarkdownToPlainText("- First\n  * Second\n+ Third [plain] [unclosed](url"),
    ).toBe("First Second Third [plain] [unclosed](url");
    expect(stripMarkdownToPlainText("unclosed [bracket")).toBe("unclosed [bracket");
    expect(stripMarkdownToPlainText(null)).toBe("");

    expect(formatEventExcerpt("01-01 and if sunday then next monday")).toBe(
      "Annual · Jan 1 (weekday observed)",
    );
    expect(formatEventExcerpt("02-14")).toBe("Annual · Feb 14");
    expect(formatEventExcerpt("3rd monday in January")).toBe(
      "Annual · 3rd Monday in January",
    );
    expect(formatEventExcerpt("last monday in May")).toBe(
      "Annual · Last Monday in May",
    );
    expect(formatEventExcerpt("Doorbuster electronics discounts")).toBe(
      "Doorbuster electronics discounts",
    );
    expect(formatEventExcerpt(null)).toBe("");
  });

  it("builds annual activity, category breakdown, spotlight selection, and calendar exports", () => {
    const ref = new Date("2026-05-15T12:00:00.000Z").getTime();
    const events = [
      {
        pkey: "e-1",
        name: "Spring Sale, VIP; Edition",
        event_type: "sale",
        description: "**Save** big\nLine 2",
        location: "Online, US",
        website: "https://example.com/sale",
        start_time: "2026-05-14T10:00:00.000Z",
        end_time: "2026-05-18T10:00:00.000Z",
      },
      {
        pkey: "e-2",
        name: "Autumn Launch",
        event_type: "launch",
        allday: true,
        start_time: "2026-09-10T00:00:00.000Z",
      },
    ];

    const activity = buildMonthlyEventActivity(events, 2026, "en");
    expect(activity.months).toHaveLength(12);
    expect(activity.months[4]?.count).toBe(1);
    expect(activity.months[8]?.count).toBe(1);
    expect(activity.months[4]?.href).toBe("/event-list/2026-05");
    expect(activity.chartOption?.chart).toBe("bar");
    expect(buildMonthlyEventActivity([], 2026, "en").chartOption).toBeNull();

    const breakdown = buildEventTypeBreakdown(events);
    expect(breakdown.counts.map((c) => c.type)).toEqual(["sale", "launch"]);
    expect(breakdown.chartOption?.chart).toBe("pie");
    expect(buildEventTypeBreakdown([]).chartOption).toBeNull();

    expect(findSpotlightEvent(events, ref)).toEqual({
      event: events[0],
      status: "live",
    });
    expect(findSpotlightEvent([events[1]], ref)).toEqual({
      event: events[1],
      status: "upcoming",
    });
    expect(findSpotlightEvent([], ref)).toBeNull();

    const gcalUrl = buildGoogleCalendarUrl(events[0]);
    expect(gcalUrl).toContain("https://calendar.google.com/calendar/render?");
    expect(gcalUrl).toContain("action=TEMPLATE");
    expect(gcalUrl).toContain("dates=20260514T100000Z%2F20260518T100000Z");
    expect(gcalUrl).toContain("location=Online%2C+US");
    expect(buildGoogleCalendarUrl({})).toBeNull();

    const ics = buildEventIcsContent(events[0]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("UID:e-1@stingymouse.com");
    expect(ics).toContain("SUMMARY:Spring Sale\\, VIP\\; Edition");
    expect(ics).toContain("LOCATION:Online\\, US");
    expect(ics).toContain("URL:https://example.com/sale");
    expect(ics).toContain("END:VCALENDAR");

    const allDayIcs = buildEventIcsContent(events[1]);
    expect(allDayIcs).toContain("DTSTART;VALUE=DATE:20260910");
    expect(allDayIcs).toContain("DTEND;VALUE=DATE:20260911");
    expect(buildEventIcsContent({})).toBeNull();

    // Floating all-day holidays stored as UTC midnight exclusive DTEND stay on their single calendar day
    const christmas = {
      pkey: "xmas",
      name: "Christmas Day",
      event_type: "public",
      allday: true,
      ignore_timezone: true,
      start_time: "2026-12-25T00:00:00.000Z",
      end_time: "2026-12-26T00:00:00.000Z",
    };
    expect(readEventType(christmas)).toBe("public");
    expect(readEventType({ event_type: "observance" })).toBe("observance");
    expect(readEventType({ event_type: "bank" })).toBe("bank");
    expect(readEventType({ event_type: "optional" })).toBe("optional");
    expect(formatEventDuration(christmas, "en")).toBe("All day");
    expect(formatEventScheduleRange(christmas, "en")).toContain("Dec 25, 2026");
    expect(formatEventScheduleRange(christmas, "en")).toContain("All day");
    const decSpans = buildDayEventSpans([christmas], buildCalendarDays(new Date(2026, 11, 1)));
    expect(Object.keys(decSpans)).toEqual(["2026-12-25"]);
    expect(buildEventIcsContent(christmas)).toContain("DTEND;VALUE=DATE:20261226");
  });
});
