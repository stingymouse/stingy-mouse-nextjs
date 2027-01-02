import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { EventListRouteClient } from "../event-list-route-client";
import { isSafeEntityParam } from "@/lib/entity-param";
import { buildPageMetadata } from "@/lib/metadata";
import {
  getEventDetail,
  getEventsByRange,
  getEventsByYear,
} from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Shopping Events",
  "Track upcoming seasonal sales and shopping events on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

function parseMonthToken(value: string | undefined): { year: number; month: number } | null {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month] = value.split("-").map(Number);
  if (!year || month < 1 || month > 12) {
    return null;
  }

  return { year, month };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const now = new Date();
  let calendarMonth = {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
  };
  let selectedEvent = null;

  const createMode = slug?.[0] === "create";

  if (createMode) {
    redirect("/entity-create/event");
  }

  if (slug?.[0] === "view" && slug[1] && isSafeEntityParam(slug[1])) {
    selectedEvent = await getEventDetail(slug[1]);
    if (selectedEvent && typeof selectedEvent.start_time === "string") {
      const selectedDate = new Date(selectedEvent.start_time);
      if (!Number.isNaN(selectedDate.getTime())) {
        calendarMonth = {
          year: selectedDate.getUTCFullYear(),
          month: selectedDate.getUTCMonth() + 1,
        };
      }
    }
  } else {
    const monthFromSlug = parseMonthToken(slug?.[0]);
    if (monthFromSlug) {
      calendarMonth = monthFromSlug;
    }
  }

  const firstOfMonthUtc = new Date(Date.UTC(calendarMonth.year, calendarMonth.month - 1, 1));
  const lastOfMonthUtc = new Date(Date.UTC(calendarMonth.year, calendarMonth.month, 0));
  const start = new Date(
    Date.UTC(
      calendarMonth.year,
      calendarMonth.month - 1,
      1 - firstOfMonthUtc.getUTCDay(),
      0,
      0,
      0,
      0,
    ),
  );
  const end = new Date(
    Date.UTC(
      calendarMonth.year,
      calendarMonth.month - 1,
      lastOfMonthUtc.getUTCDate() + (6 - lastOfMonthUtc.getUTCDay()),
      23,
      59,
      59,
      999,
    ),
  );

  const upcomingStart = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - 1,
      0,
      0,
      0,
      0,
    ),
  );
  const upcomingEnd = new Date(
    Date.UTC(
      now.getUTCFullYear() + 2,
      now.getUTCMonth(),
      now.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );

  const [events, yearEvents, upcomingEvents] = await Promise.all([
    getEventsByRange(start.toISOString(), end.toISOString()),
    getEventsByYear(calendarMonth.year),
    getEventsByRange(upcomingStart.toISOString(), upcomingEnd.toISOString()),
  ]);
  const monthDateToken = `${calendarMonth.year}-${String(calendarMonth.month).padStart(2, "0")}-01`;

  return (
    <EventListRouteClient
      monthDateIso={monthDateToken}
      initialEvents={events}
      initialYearEvents={yearEvents}
      initialUpcomingEvents={upcomingEvents}
      initialSelectedEvent={selectedEvent}
      selectedEventId={slug?.[0] === "view" ? (slug[1] ?? null) : null}
    />
  );
}
