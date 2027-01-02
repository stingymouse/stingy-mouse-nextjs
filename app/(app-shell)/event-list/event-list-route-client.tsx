"use client";

import React from "react";

import { EventListPage } from "@/components/page/event/event-list-page";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { EntityRecord } from "@/lib/stingy-mouse-api";

type EventListRouteClientProps = {
  initialEvents: EntityRecord[];
  initialYearEvents?: EntityRecord[];
  initialUpcomingEvents?: EntityRecord[];
  initialSelectedEvent: EntityRecord | null;
  monthDateIso: string;
  selectedEventId?: string | null;
};

export function EventListRouteClient({
  initialEvents,
  initialYearEvents,
  initialUpcomingEvents,
  initialSelectedEvent,
  monthDateIso,
  selectedEventId = null,
}: EventListRouteClientProps) {
  const auth = useAuth();
  const [fetchedEvent, setFetchedEvent] = React.useState<{
    id: string;
    data: EntityRecord | null;
  } | null>(null);
  const selectedEvent =
    initialSelectedEvent ??
    (selectedEventId && fetchedEvent?.id === selectedEventId ? fetchedEvent.data : null);

  React.useEffect(() => {
    if (selectedEvent || !selectedEventId || !auth.profile) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
          `/event/detail/${encodeURIComponent(selectedEventId)}?trackView=false`,
        );

        if (!cancelled) {
          setFetchedEvent({
            id: selectedEventId,
            data: unwrapBackendData(response),
          });
        }
      } catch (error) {
        console.error(error);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [auth.profile, selectedEvent, selectedEventId]);

  return (
    <EventListPage
      monthDateIso={monthDateIso}
      events={initialEvents}
      yearEvents={initialYearEvents}
      upcomingEvents={initialUpcomingEvents}
      selectedEvent={selectedEvent}
    />
  );
}
