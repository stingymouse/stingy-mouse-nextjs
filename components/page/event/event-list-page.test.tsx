import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const routerReplaceMock = vi.fn();
const fetchBackendWithAuthMock = vi.fn();
let pathnameMock = "/event-list/2026-05";

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    prefetch?: boolean;
  }) => {
    void _prefetch;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: routerReplaceMock,
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => pathnameMock,
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
  }: {
    option: unknown;
    emptyMessage?: string;
  }) => (
    <div data-testid="modern-chart-surface">
      {option ? "chart-ready" : (emptyMessage ?? "chart-empty")}
    </div>
  ),
}));

vi.mock("@/components/page/event/event-list-controls", () => ({
  EventListControls: ({
    previousMonthHref,
    currentMonthHref,
    nextMonthHref,
  }: {
    previousMonthHref: string;
    currentMonthHref: string;
    nextMonthHref: string;
  }) => (
    <div data-testid="event-list-controls">
      <a href={previousMonthHref}>Prev</a>
      <a href={currentMonthHref}>Today</a>
      <a href={nextMonthHref}>Next</a>
    </div>
  ),
  EventCreateAction: () => <button type="button">Add Event</button>,
}));

vi.mock("@/components/page/shared/entity-management-panel", () => ({
  EntityManagementPanel: ({ entityTitle }: { entityTitle: string }) => (
    <div data-testid="entity-management-panel">{entityTitle}</div>
  ),
}));

vi.mock("@/components/page/shared/entity-image", () => ({
  EntityImage: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}));

vi.mock("@/components/page/shared/entity-image-carousel", () => ({
  EntityImageCarousel: ({ images, alt }: { images: string[]; alt: string }) => (
    <div data-testid="event-image-carousel">{`${alt} (${images.length})`}</div>
  ),
}));

import { LocaleProvider } from "@/components/providers/locale-provider";
import { EventListPage } from "./event-list-page";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

function renderWithLocale(ui: React.ReactElement) {
  return render(<LocaleProvider initialLocale="en">{ui}</LocaleProvider>);
}

const REFERENCE_NOW = new Date(2026, 4, 15, 12, 0, 0).getTime();

const SAMPLE_EVENTS: EntityRecord[] = [
  {
    pkey: "ev-live",
    name: "Spring Mega Sale",
    event_type: "sale",
    description: "**Up to 50% off** across top stores.",
    organizer: "StingyMouse Curators",
    location: "Online",
    website: "https://deals.example.com/spring",
    media: '["https://cdn.example.com/spring.png"]',
    start_time: new Date(2026, 4, 14, 9, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 17, 21, 0, 0).toISOString(),
    tz: "America/Los_Angeles",
    User: { pkey: "u-1", name: "Alice" },
    News: [
      {
        pkey: "deal-1",
        title: "4K Monitor 40% Off",
        Item: { pkey: "item-1", name: "UltraSharp 4K" },
      },
      {
        pkey: "deal-2",
        title: "Mechanical Keyboard Bundle",
      },
    ],
  },
  {
    pkey: "ev-upcoming",
    name: "Nova Phone Launch",
    event_type: "launch",
    description: "Next-gen flagship reveal keynote.",
    organizer: "Nova Corp",
    location: "San Jose, CA",
    website: "https://nova.example.com",
    start_time: new Date(2026, 4, 22, 10, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 22, 12, 0, 0).toISOString(),
    News: [],
  },
  {
    pkey: "ev-ended",
    name: "Early May Holiday Promo",
    event_type: "holiday",
    description: "Long weekend clearance.",
    allday: true,
    start_time: new Date(2026, 4, 2, 0, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 3, 23, 59, 0).toISOString(),
    News: [],
  },
];

const EXTRA_DAY_EVENTS: EntityRecord[] = [
  ...SAMPLE_EVENTS,
  {
    pkey: "ev-extra-1",
    name: "Flash Drop A",
    event_type: "promotion",
    start_time: new Date(2026, 4, 15, 8, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 15, 20, 0, 0).toISOString(),
  },
  {
    pkey: "ev-extra-2",
    name: "Flash Drop B",
    event_type: "promotion",
    start_time: new Date(2026, 4, 15, 10, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 15, 22, 0, 0).toISOString(),
  },
  {
    pkey: "ev-extra-3",
    name: "Flash Drop C",
    event_type: "other",
    start_time: new Date(2026, 4, 15, 11, 0, 0).toISOString(),
    end_time: new Date(2026, 4, 15, 23, 0, 0).toISOString(),
  },
];

describe("EventListPage", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(REFERENCE_NOW);
    routerReplaceMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    pathnameMock = "/event-list/2026-05";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders next 3 upcoming events grid, prominent month heading, and grouped yearly overview", () => {
    const yearEvents: EntityRecord[] = [
      ...SAMPLE_EVENTS,
      {
        pkey: "ev-nov",
        name: "Black Friday Preview",
        event_type: "sale",
        start_time: new Date(2026, 10, 27, 0, 0, 0).toISOString(),
      },
    ];

    renderWithLocale(
      <EventListPage
        monthDateIso="2026-05-01T00:00:00.000Z"
        events={SAMPLE_EVENTS}
        yearEvents={yearEvents}
        selectedEvent={null}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /calendar and events/i,
    );
    expect(screen.getByRole("heading", { level: 2, name: /may 2026/i })).toBeInTheDocument();

    const upNextRegion = screen.getByRole("region", { name: /next upcoming events/i });
    expect(within(upNextRegion).getByRole("button", { name: "Spring Mega Sale" })).toBeInTheDocument();
    expect(within(upNextRegion).getByRole("button", { name: "Nova Phone Launch" })).toBeInTheDocument();
    expect(within(upNextRegion).getByRole("button", { name: "Black Friday Preview" })).toBeInTheDocument();
    expect(within(upNextRegion).getByText("2 linked deals")).toBeInTheDocument();

    const yearlySection = screen.getByRole("region", { name: /2026 yearly overview/i });
    expect(within(yearlySection).getByText("4 scheduled in 2026")).toBeInTheDocument();

    const monthNav = within(yearlySection).getByRole("navigation", {
      name: /2026 month quick navigation/i,
    });
    expect(within(monthNav).getAllByRole("link")).toHaveLength(12);
    expect(within(monthNav).getByRole("link", { current: "page" })).toHaveAttribute(
      "href",
      "/event-list/2026-05",
    );

    expect(within(yearlySection).getAllByTestId("modern-chart-surface")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Early May Holiday Promo" })).toBeInTheDocument();
  });

  it("filters by search, status, event type, and linked deals, switches to table view, and resets", () => {
    renderWithLocale(
      <EventListPage
        monthDateIso="2026-05-01T00:00:00.000Z"
        events={SAMPLE_EVENTS}
        yearEvents={SAMPLE_EVENTS}
        selectedEvent={null}
      />,
    );

    const monthSection = within(screen.getByRole("region", { name: /may 2026/i }));
    const searchInput = monthSection.getByLabelText("Search events");
    fireEvent.change(searchInput, { target: { value: "San Jose" } });
    expect(monthSection.getByRole("button", { name: "Nova Phone Launch" })).toBeInTheDocument();
    expect(monthSection.queryByRole("button", { name: "Early May Holiday Promo" })).not.toBeInTheDocument();

    fireEvent.click(monthSection.getByRole("button", { name: "Reset filters" }));
    expect(monthSection.getByRole("button", { name: "Early May Holiday Promo" })).toBeInTheDocument();

    const statusGroup = monthSection.getByRole("group", { name: /filter by status/i });
    fireEvent.click(within(statusGroup).getByRole("button", { name: "Ended" }));
    expect(monthSection.getByRole("button", { name: "Early May Holiday Promo" })).toBeInTheDocument();
    expect(monthSection.queryByRole("button", { name: "Nova Phone Launch" })).not.toBeInTheDocument();

    fireEvent.click(monthSection.getByRole("button", { name: "Reset filters" }));

    fireEvent.click(monthSection.getByRole("button", { name: /with linked deals/i }));
    expect(monthSection.getByRole("button", { name: "Spring Mega Sale" })).toBeInTheDocument();
    expect(monthSection.queryByRole("button", { name: "Nova Phone Launch" })).not.toBeInTheDocument();

    fireEvent.click(monthSection.getByRole("button", { name: "Reset filters" }));

    // Sort by name
    fireEvent.change(monthSection.getByLabelText("Sort events"), { target: { value: "name" } });
    fireEvent.change(monthSection.getByLabelText("Sort events"), { target: { value: "deals" } });
    fireEvent.change(monthSection.getByLabelText("Sort events"), { target: { value: "duration" } });
    fireEvent.change(monthSection.getByLabelText("Sort events"), { target: { value: "soonest" } });

    const categoryGroup = screen.getByRole("group", { name: /filter by event category/i });
    fireEvent.click(within(categoryGroup).getByRole("button", { name: /launch/i }));
    expect(monthSection.getByRole("button", { name: "Nova Phone Launch" })).toBeInTheDocument();
    expect(monthSection.queryByRole("button", { name: "Spring Mega Sale" })).not.toBeInTheDocument();

    // Switch to Table view
    fireEvent.click(monthSection.getByRole("button", { name: "Table view" }));
    const tableRegion = monthSection.getByRole("region", { name: /events schedule table/i });
    expect(tableRegion).not.toHaveAttribute("tabindex");
    expect(within(tableRegion).getByRole("button", { name: "Nova Phone Launch" })).toBeInTheDocument();

    // Empty filter state
    fireEvent.change(searchInput, { target: { value: "nonexistent-keyword" } });
    expect(monthSection.getByText("No events match your current filters.")).toBeInTheDocument();
  });

  it("renders multi-day calendar spans and expands overflow days with +N more", () => {
    renderWithLocale(
      <EventListPage
        monthDateIso="2026-05-01T00:00:00.000Z"
        events={EXTRA_DAY_EVENTS}
        yearEvents={EXTRA_DAY_EVENTS}
        selectedEvent={null}
      />,
    );

    const monthSection = within(screen.getByRole("region", { name: /may 2026/i }));
    fireEvent.click(monthSection.getByRole("button", { name: "Calendar" }));

    // Spring Mega Sale spans May 14–17 (4 calendar cells)
    expect(monthSection.getAllByRole("button", { name: "Spring Mega Sale" })).toHaveLength(4);

    // May 15 has 4 events (Spring Mega Sale + 3 flash drops), showing 3 + "+1 more"
    const expandButton = monthSection.getByRole("button", { name: "+1 more" });
    fireEvent.click(expandButton);
    expect(monthSection.getByRole("button", { name: "Flash Drop C" })).toBeInTheDocument();
  });

  it("opens EventDetailDrawer with metadata, calendar exports, clipboard copy, and linked deals", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const createObjectUrlMock = vi.fn().mockReturnValue("blob:event-ics");
    const revokeObjectUrlMock = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, {
      createObjectURL: createObjectUrlMock,
      revokeObjectURL: revokeObjectUrlMock,
    }));

    const spotlightEvent = SAMPLE_EVENTS[0];
    pathnameMock = "/event-list/view/ev-live";

    renderWithLocale(
      <EventListPage
        monthDateIso="2026-05-01T00:00:00.000Z"
        events={SAMPLE_EVENTS}
        yearEvents={SAMPLE_EVENTS}
        selectedEvent={spotlightEvent}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("StingyMouse Curators")).toBeInTheDocument();
    expect(within(dialog).getByText("America/Los_Angeles")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Alice" })).toHaveAttribute(
      "href",
      "/user/u-1",
    );
    expect(within(dialog).getByRole("link", { name: /visit website/i })).toHaveAttribute(
      "href",
      "https://deals.example.com/spring",
    );
    expect(within(dialog).getByRole("link", { name: /google calendar/i })).toHaveAttribute(
      "href",
      expect.stringContaining("https://calendar.google.com/calendar/render?"),
    );

    const dealsSection = within(dialog).getByTestId("event-related-deals");
    expect(within(dealsSection).getByRole("link", { name: "4K Monitor 40% Off" })).toHaveAttribute(
      "href",
      "/news-detail/deal-1",
    );
    expect(within(dealsSection).getByRole("link", { name: "UltraSharp 4K" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );

    fireEvent.click(within(dialog).getByRole("button", { name: /download \.ics/i }));
    expect(createObjectUrlMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlMock).toHaveBeenCalledWith("blob:event-ics");

    fireEvent.click(within(dialog).getByRole("button", { name: /copy link/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("/event-list/view/ev-live"),
      );
    });
    expect(within(dialog).getByRole("button", { name: /copied/i })).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /close/i }));
    expect(routerReplaceMock).toHaveBeenCalledWith("/event-list/2026-05", { scroll: false });
  });

  it("shows unbounded cross-year next 3 events and toggles Yearly Overview between years", async () => {
    const decNow = new Date(2026, 11, 29, 12, 0, 0).getTime();
    vi.spyOn(Date, "now").mockReturnValue(decNow);
    const decEvents: EntityRecord[] = [
      {
        pkey: "ev-nye",
        name: "New Year's Eve",
        event_type: "holiday",
        start_time: new Date(2026, 11, 31, 0, 0, 0).toISOString(),
      },
    ];
    const upcomingEvents: EntityRecord[] = [
      ...decEvents,
      {
        pkey: "ev-nyd",
        name: "New Year's Day Sale",
        event_type: "sale",
        start_time: new Date(2027, 0, 1, 0, 0, 0).toISOString(),
      },
      {
        pkey: "ev-ces",
        name: "CES 2027 Keynote",
        event_type: "launch",
        start_time: new Date(2027, 0, 6, 9, 0, 0).toISOString(),
      },
      {
        pkey: "ev-fourth",
        name: "Lunar New Year",
        event_type: "holiday",
        start_time: new Date(2027, 1, 6, 0, 0, 0).toISOString(),
      },
    ];
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: upcomingEvents.slice(1),
    });

    renderWithLocale(
      <EventListPage
        monthDateIso="2026-12-01T00:00:00.000Z"
        events={decEvents}
        yearEvents={decEvents}
        upcomingEvents={upcomingEvents}
        selectedEvent={null}
      />,
    );

    const upNextRegion = screen.getByRole("region", { name: /next upcoming events/i });
    expect(within(upNextRegion).getByRole("button", { name: "New Year's Eve" })).toBeInTheDocument();
    expect(within(upNextRegion).getByRole("button", { name: "New Year's Day Sale" })).toBeInTheDocument();
    expect(within(upNextRegion).getByRole("button", { name: "CES 2027 Keynote" })).toBeInTheDocument();
    expect(within(upNextRegion).queryByRole("button", { name: "Lunar New Year" })).not.toBeInTheDocument();

    const yearly2026 = screen.getByRole("region", { name: /2026 yearly overview/i });
    fireEvent.click(within(yearly2026).getByRole("button", { name: "Next year (2027)" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/event/list/year/2027");
      expect(screen.getByRole("region", { name: /2027 yearly overview/i })).toBeInTheDocument();
      expect(screen.getByText("3 scheduled in 2027")).toBeInTheDocument();
    });

    const yearly2027 = screen.getByRole("region", { name: /2027 yearly overview/i });
    const monthNav2027 = within(yearly2027).getByRole("navigation", {
      name: /2027 month quick navigation/i,
    });
    expect(within(monthNav2027).getByRole("link", { name: /jan/i })).toHaveAttribute(
      "href",
      "/event-list/2027-01",
    );
  });
});
