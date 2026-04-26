import Link from "next/link";

import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { PageIntro } from "@/components/page/shared/page-intro";
import { EntityRecord, resolveEntityDescription, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type EventListPageProps = {
  monthDate: Date;
  events: EntityRecord[];
  selectedEvent: EntityRecord | null;
  createMode: boolean;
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

function formatRangeLabel(date: Date) {
  const start = new Date(date);
  start.setDate(start.getDate() - 14);
  const end = new Date(date);
  end.setDate(end.getDate() + 14);

  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
  });

  return `${formatter.format(start)} - ${formatter.format(end)}`;
}

function formatEventDate(value: unknown, options?: Intl.DateTimeFormatOptions) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", options ?? {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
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

export function EventListPage({
  monthDate,
  events,
  selectedEvent,
  createMode,
}: EventListPageProps) {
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
  const selectedUser =
    selectedEvent && typeof selectedEvent.User === "object" && selectedEvent.User
      ? (selectedEvent.User as Record<string, unknown>)
      : null;
  const selectedUserId =
    selectedUser && typeof selectedUser.pkey === "string" ? selectedUser.pkey : null;
  const selectedUserName =
    selectedUser && typeof selectedUser.name === "string" ? selectedUser.name : "Unknown";

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Events"
        title="Calendar and event listings"
        description="This route now restores the old event surface with a month view, direct event drill-in, and the existing backend event feed."
      />

      {createMode ? <EventCreatePanel /> : null}

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              {new Intl.DateTimeFormat("en-US", {
                month: "long",
                year: "numeric",
              }).format(monthDate)}
            </h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Nearing Events ({formatRangeLabel(monthDate)})
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={formatMonthPath(previousMonth)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              Previous month
            </Link>
            <Link
              href="/event-list"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              This month
            </Link>
            <Link
              href={formatMonthPath(nextMonth)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              Next month
            </Link>
            <Link
              href="/event-list/create"
              className="rounded-full border border-[#00989b] px-4 py-2 text-sm font-medium text-[#007c83] transition hover:bg-[#f0fbfb]"
            >
              Create event
            </Link>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-[1.25rem] border border-slate-200">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-[#f7fbfb] text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
              <div key={label} className="px-3 py-3">
                {label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarDays.map((day) => {
              const key = day.toISOString().slice(0, 10);
              const items = dayEvents[key] ?? [];
              const inMonth = day.getMonth() === monthDate.getMonth();

              return (
                <div
                  key={key}
                  className={[
                    "min-h-[8.5rem] border-b border-r border-slate-200 p-3",
                    inMonth ? "bg-white" : "bg-slate-50/70 text-slate-400",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{day.getDate()}</span>
                    {items.length > 0 ? (
                      <span className="rounded-full bg-[#e7f8f7] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#007c83]">
                        {items.length}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-3 space-y-2">
                    {items.slice(0, 3).map((event) => {
                      const id = resolveEntityId(event);
                      return (
                        <Link
                          key={id}
                          href={`/event-list/view/${encodeURIComponent(id)}`}
                          className="block rounded-lg bg-[#f6fbfb] px-2 py-1.5 text-xs leading-5 text-slate-700 transition hover:bg-[#ecf8f8]"
                        >
                          {resolveEntityTitle(event, "Event")}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Events This Month</h2>
          <div className="mt-6 space-y-4">
            {currentMonthEvents.length > 0 ? (
              currentMonthEvents.map((event, index) => {
                const id = resolveEntityId(event, `event-${index + 1}`);
                const start = formatEventDate(event.start_time);
                const end = formatEventDate(event.end_time);
                const summary =
                  resolveEntityDescription(event) ?? "No event description was provided.";

                return (
                  <Link
                    key={id}
                    href={`/event-list/view/${encodeURIComponent(id)}`}
                    className="block rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-4 transition hover:border-[#b1e7e7] hover:shadow-[0_14px_34px_rgba(0,179,179,0.1)]"
                  >
                    <h3 className="text-base font-semibold text-slate-900">
                      {resolveEntityTitle(event, `Event ${index + 1}`)}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {summary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#007c83]">
                      {start ? <span className="rounded-full bg-[#eaf9f8] px-3 py-1">Starts {start}</span> : null}
                      {end ? <span className="rounded-full bg-[#f0f7f7] px-3 py-1 text-slate-500">Ends {end}</span> : null}
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
                No published events are scheduled in this month.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">
            {selectedEvent ? "Selected Event" : "Event Details"}
          </h2>
          {selectedEvent ? (
            <div className="mt-6">
              <h3 className="text-2xl font-semibold text-slate-900">
                {resolveEntityTitle(selectedEvent, "Event")}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {resolveEntityDescription(selectedEvent) ?? "No description available for this event."}
              </p>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <p>
                  <span className="font-semibold text-slate-900">Starts:</span>{" "}
                  {formatEventDate(selectedEvent.start_time) ?? "N/A"}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Ends:</span>{" "}
                  {formatEventDate(selectedEvent.end_time) ?? "N/A"}
                </p>
                {selectedUserId ? (
                  <p>
                    <span className="font-semibold text-slate-900">Posted by:</span>{" "}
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
            <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
              Pick an event from the calendar or the month list to inspect it more closely.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
