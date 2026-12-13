import type { Metadata } from "next";

import { EventListRouteClient } from "../event-list-route-client";
import { buildPageMetadata } from "@/lib/metadata";
import { getEventDetail, getEventsByRange } from "@/lib/stingy-mouse-api";
import { redirect } from "next/navigation";

export const metadata: Metadata = buildPageMetadata(
  "Shopping Events",
  "Track upcoming seasonal sales and shopping events on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

function parseMonthToken(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month] = value.split("-").map(Number);
  if (!year || !month) {
    return null;
  }

  return new Date(year, month - 1, 1);
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const now = new Date();
  let monthDate = new Date(now.getFullYear(), now.getMonth(), 1);
  let selectedEvent = null;

  const createMode = slug?.[0] === "create";

  if (createMode) {
    redirect("/entity-create/event");
  }

  if (slug?.[0] === "view" && slug[1]) {
    selectedEvent = await getEventDetail(slug[1]);
    if (selectedEvent && typeof selectedEvent.start_time === "string") {
      const selectedDate = new Date(selectedEvent.start_time);
      if (!Number.isNaN(selectedDate.getTime())) {
        monthDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      }
    }
  } else {
    const monthFromSlug = parseMonthToken(slug?.[0]);
    if (monthFromSlug) {
      monthDate = monthFromSlug;
    }
  }

  const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  end.setDate(end.getDate() + (6 - end.getDay()));

  const events = await getEventsByRange(start.toISOString(), end.toISOString());

  return (
    <EventListRouteClient
      monthDateIso={monthDate.toISOString()}
      initialEvents={events}
      initialSelectedEvent={selectedEvent}
      selectedEventId={slug?.[0] === "view" ? slug[1] ?? null : null}
    />
  );
}
