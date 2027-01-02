import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const {
  routerPushMock,
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
} = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: { data?: unknown } | null) =>
    payload && typeof payload === "object" && "data" in payload
      ? (payload.data ?? null)
      : payload,
  ),
}));

let latestChartOption:
  | {
      tooltipFormatter?: (
        payload: Record<string, unknown>,
      ) => string | null | undefined;
    }
  | undefined;
let latestChartOnPointClick: ((params: unknown) => void) | undefined;
let latestChartOnPointHover: ((params: unknown | null) => void) | undefined;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
}));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));
vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    unwrapBackendDataMock(payload as { data?: unknown } | null),
}));
vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
    onPointClick,
    onPointHover,
  }: {
    option?: {
      tooltipFormatter?: (
        payload: Record<string, unknown>,
      ) => string | null | undefined;
    } | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
    onPointHover?: (params: unknown | null) => void;
  }) => {
    latestChartOption = option ?? undefined;
    latestChartOnPointClick = onPointClick;
    latestChartOnPointHover = onPointHover;
    return (
      <div
        data-testid="chart-surface"
        data-empty-message={emptyMessage ?? ""}
        data-option={option ? JSON.stringify(option) : ""}
      />
    );
  },
}));
vi.mock("@/components/page/settings/watch-item-management-drawer", () => ({
  WatchItemManagementDrawer: ({
    open,
    item,
    onClose,
    onUnwatched,
  }: {
    open: boolean;
    item: { pkey?: string; name?: string } | null;
    onClose: () => void;
    onUnwatched?: () => void;
  }) =>
    open && item ? (
      <div data-testid="watch-item-drawer" data-item-id={item.pkey ?? ""}>
        <span>{item.name}</span>
        <button type="button" onClick={onClose}>
          Close drawer
        </button>
        <button type="button" onClick={() => onUnwatched?.()}>
          Simulate unwatch
        </button>
      </div>
    ) : null,
}));

import { UserWatchlistPageClient } from "./user-watchlist-page-client";

const ROW_COST = {
  pkey: "row-1",
  item_id: "item-1",
  enabled: true,
  criteria_type: "cost",
  criteria_value: 45,
  comparison: null, // legacy row: below-or-equal
  frequency: "now",
  method: ["email"],
  Item: { pkey: "item-1", name: "Hat" },
};
const ROW_PERCENT = {
  pkey: "row-2",
  item_id: "item-2",
  enabled: false,
  criteria_type: "percent_last",
  criteria_value: 10,
  comparison: "gte",
  frequency: "day",
  method: ["email"],
  Item: { pkey: "item-2", name: "Boots" },
};
const NEWS = [
  {
    pkey: "news-2",
    title: "Newer deal",
    price: 80,
    shipping: 10,
    incentive_amount: 5,
    created_at: "2026-06-02T00:00:00Z",
    bulk_deal: true,
    bulk_quantity: 5,
    site_id: "site-costco",
    Site: { pkey: "site-costco", name: "Costco" },
  },
  {
    pkey: "news-1",
    title: "Older deal",
    price: 90,
    shipping: 0,
    incentive_amount: 0,
    created_at: "2026-05-01T00:00:00Z",
    site_id: "site-amazon",
    Site: { pkey: "site-amazon", name: "Amazon" },
  },
];describe("UserWatchlistPageClient", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    routerPushMock.mockReset();
    latestChartOption = undefined;
    latestChartOnPointClick = undefined;
    latestChartOnPointHover = undefined;
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("shows the sign-in prompt when the viewer is signed out", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<UserWatchlistPageClient />);

    expect(
      screen.getByText("Sign in to view your watched items and price alerts."),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Open login" }).getAttribute("href"),
    ).toBe("/login");
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("lists watched items with criteria summaries and shows news, chart, and latest link", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST, ROW_PERCENT] };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    // item names and criteria summaries (legacy cost row uses ≤)
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Hat/ })).toBeTruthy();
      expect(screen.getByRole("button", { name: /Boots/ })).toBeTruthy();
    });
    expect(screen.getByRole("link", { name: "Hat" }).getAttribute("href")).toBe(
      "/item-detail/item-1",
    );
    expect(screen.getByRole("button", { name: /Manage alert/ })).toBeTruthy();
    expect(screen.getAllByText("Price ≤ $45").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Discount ≥ 10% (vs last)")).toBeTruthy();
    expect(screen.getAllByText("Alerts on").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Alerts off")).toBeTruthy();
    expect(screen.getAllByText("Immediately").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("By end of the day")).toBeTruthy();

    // first row with an item is auto-selected and its news loads
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-1",
      );
    });

    // news sorted newest-first with effective price (80 + 10 - 5 = 85)
    const newerTitle = await screen.findByText("Newer deal");
    const olderTitle = screen.getByText("Older deal");
    expect(
      newerTitle.compareDocumentPosition(olderTitle) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getAllByText("$85.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("$90.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Min")).toBeTruthy();
    expect(screen.getByText("Max")).toBeTruthy();

    // latest-update link points at the newest news row
    const latestLink = screen.getByRole("link", {
      name: /Latest update: Newer deal/,
    });
    expect(latestLink.getAttribute("href")).toBe("/news-detail/news-2");

    // chart renders with ISO time-scale x values, 5 ticks, min/max markers, and tight y-bounds
    const chartEl = screen.getByTestId("chart-surface");
    const parsedOption = JSON.parse(
      chartEl.getAttribute("data-option") ?? "{}",
    ) as {
      xTickCount?: number;
      yMin?: number;
      yMax?: number;
      data?: Array<{ data: Array<{ x: string; y: number }> }>;
      markers?: Array<{ id?: string; label?: string }>;
    };
    expect(parsedOption.xTickCount).toBe(5);
    expect(parsedOption.data?.[0]?.data.map((pt) => pt.x)).toEqual([
      "2026-05-01T00:00:00.000Z",
      "2026-06-02T00:00:00.000Z",
    ]);
    expect(parsedOption.yMin).toBeLessThan(85);
    expect(parsedOption.yMax).toBeGreaterThan(90);
    expect(parsedOption.markers?.map((m) => m.label)).toEqual([
      "Max $90.00",
      "Min $85.00",
    ]);

    // selecting another item loads its (empty) news state
    fireEvent.click(screen.getByRole("button", { name: /Boots/ }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-2",
      );
    });
    expect(
      await screen.findByText("No price updates recorded for this item yet."),
    ).toBeTruthy();
  });

  it("shows the empty state when nothing is watched", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<UserWatchlistPageClient />);

    expect(
      await screen.findByText(/haven't watched any items with price alerts/i),
    ).toBeTruthy();
  });

  it("shows an alert when the watchlist fails to load", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("down"));

    render(<UserWatchlistPageClient />);

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe(
      "We couldn't load your watched items.",
    );
  });

  it("renders any-criteria, discount-lowest, week frequency, and sparse news", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return {
          data: [
            {
              pkey: "row-3",
              item_id: "item-3",
              enabled: true,
              criteria_type: "any",
              criteria_value: null,
              comparison: null,
              frequency: "week",
              method: ["email"],
              Item: { pkey: "item-3", name: "Scarf" },
            },
            {
              pkey: "row-4",
              item_id: "item-4",
              enabled: false,
              criteria_type: "dollar_lowest",
              criteria_value: null,
              comparison: "gt",
              frequency: null,
              method: ["email"],
              Item: { pkey: "item-4", name: "Coat" },
            },
          ],
        };
      }
      return {
        data: {
          News: [
            {
              pkey: "news-8",
              title: "No prices yet",
              price: null,
              shipping: null,
              incentive_amount: null,
              created_at: null,
            },
            {
              pkey: "news-9",
              title: "Bad date",
              price: 5,
              shipping: 0,
              incentive_amount: 0,
              created_at: "not-a-date",
            },
          ],
        },
      };
    });

    render(<UserWatchlistPageClient />);

    expect((await screen.findAllByText("Any price change")).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("By end of the week").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Discount >.*\(vs lowest\)/)).toBeTruthy();
    // row-4 has no frequency → falls back to "Immediately"
    expect(screen.getAllByText("Immediately").length).toBeGreaterThan(0);

    // auto-selects the first row with an item (Scarf) and renders sparse news
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-3",
      );
    });
    expect(await screen.findByText("No prices yet")).toBeTruthy();
    // null price/shipping/incentive coalesce to $0.00
    expect(screen.getAllByText("$0.00").length).toBeGreaterThan(0);
    // null and unparseable dates both render as em dashes
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("hides the detail pane for rows without an item", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "row-5",
          item_id: null,
          enabled: true,
          criteria_type: "cost",
          criteria_value: 10,
          comparison: "lte",
          frequency: "now",
          method: ["email"],
          Item: null,
        },
      ],
    });

    render(<UserWatchlistPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Price ≤ $10")).toBeTruthy();
    });
    // no item → nothing auto-selected, no analysis call, detail hidden
    expect(screen.queryByText("Price history")).toBeNull();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      expect.stringContaining("/news/analysis/"),
    );
  });

  it("includes bookmarked items without an alert rule configured yet and loads their price chart", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      if (path === "/user-watch/watch-item") {
        return {
          data: [
            { pkey: "item-1", name: "Hat", image: "https://example.com/hat.png" },
            {
              pkey: "item-99",
              name: "Bookmarked Coffee Grinder",
              image: "https://example.com/grinder.png",
            },
          ],
        };
      }
      if (path === "/news/analysis/item-99") {
        return {
          data: [
            {
              pkey: "news-99",
              title: "Grinder deal",
              price: 79,
              shipping: 0,
              incentive_amount: 0,
              created_at: "2026-12-01T00:00:00.000Z",
            },
          ],
        };
      }
      return { data: [] };
    });

    render(<UserWatchlistPageClient />);

    expect(await screen.findByRole("button", { name: /Hat/ })).toBeTruthy();
    const bookmarkedButton = await screen.findByRole("button", {
      name: /Bookmarked Coffee Grinder/,
    });
    expect(bookmarkedButton).toBeTruthy();
    expect(bookmarkedButton.textContent).toContain("Alerts off");

    fireEvent.click(bookmarkedButton);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-99",
      );
    });
    expect(await screen.findByText("Grinder deal")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Set alert/i }),
    ).toBeTruthy();
  });

  it("clears the list when the viewer signs out", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      return { data: { News: [] } };
    });

    const { rerender } = render(<UserWatchlistPageClient />);
    await screen.findByRole("button", { name: /Hat/ });

    useAuthMock.mockReturnValue({ profile: null, loading: false });
    rerender(<UserWatchlistPageClient />);

    expect(
      await screen.findByText(
        "Sign in to view your watched items and price alerts.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Hat")).toBeNull();
  });

  it("shows the no-news state when the analysis request fails", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      throw new Error("analysis down");
    });

    render(<UserWatchlistPageClient />);

    expect(
      await screen.findByText(
        "No price updates recorded for this item yet.",
      ),
    ).toBeTruthy();
  });

  it("unwraps bare news arrays from /news/analysis and labels dollar criteria with $", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return {
          data: [
            {
              pkey: "row-dollar",
              item_id: "item-dollar",
              enabled: true,
              criteria_type: "dollar_last",
              criteria_value: 15,
              comparison: "gte",
              frequency: "now",
              method: ["email"],
              Item: { pkey: "item-dollar", name: "Sneakers" },
            },
          ],
        };
      }
      if (path === "/news/analysis/item-dollar") {
        return { data: NEWS };
      }
      return { data: [] };
    });

    render(<UserWatchlistPageClient />);

    expect(await screen.findByRole("button", { name: /Sneakers/ })).toBeTruthy();
    expect(screen.getAllByText("Discount ≥ $15 (vs last)").length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText("Newer deal")).toBeTruthy();
    expect(screen.getByText("Older deal")).toBeTruthy();
  });

  it("filters price history and chart min/max by site", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    expect(await screen.findByText("Newer deal")).toBeTruthy();
    expect(screen.getByText("Older deal")).toBeTruthy();

    // Open the Ant Design site filter select and choose Costco
    const select = screen.getByRole("combobox", { name: "Filter by site" });
    fireEvent.mouseDown(select);
    const costcoOption = await screen.findByText("Costco (1)");
    fireEvent.click(costcoOption);

    await waitFor(() => {
      expect(screen.queryByText("Older deal")).toBeNull();
    });
    expect(screen.getByText("Newer deal")).toBeTruthy();

    // Chart now only has the single $85.00 Costco point
    const chartEl = screen.getByTestId("chart-surface");
    const parsedOption = JSON.parse(
      chartEl.getAttribute("data-option") ?? "{}",
    ) as {
      data?: Array<{ data: Array<{ y: number }> }>;
      markers?: Array<{ label?: string }>;
    };
    expect(parsedOption.data?.[0]?.data).toHaveLength(1);
    expect(parsedOption.data?.[0]?.data[0]?.y).toBe(85);
    expect(parsedOption.markers?.[0]?.label).toBe("$85.00");
  });

  it("paginates both watched items and price history at 15 items per page", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });

    const manyRows = Array.from({ length: 18 }, (_, index) => ({
      pkey: `row-${index + 1}`,
      item_id: `item-${index + 1}`,
      enabled: true,
      criteria_type: "any",
      criteria_value: null,
      comparison: null,
      frequency: "now",
      method: ["email"],
      Item: { pkey: `item-${index + 1}`, name: `Watched Item ${index + 1}` },
    }));

    const manyNews = Array.from({ length: 18 }, (_, index) => ({
      pkey: `news-${index + 1}`,
      title: `Deal #${index + 1}`,
      price: 100 + index,
      shipping: 0,
      incentive_amount: 0,
      created_at: new Date(
        Date.UTC(2026, 0, 1 + index),
      ).toISOString(),
      site_id: "site-costco",
      Site: { pkey: "site-costco", name: "Costco" },
    }));

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: manyRows };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: manyNews } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    // Left list shows first 15 watched items, not 16th
    expect(
      await screen.findByRole("button", { name: /Watched Item 1(?!\d)/ }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Watched Item 15/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Watched Item 16/ })).toBeNull();

    // Right table shows newest 15 deals (Deal #18 down to Deal #4), not Deal #3
    expect(await screen.findByText("Deal #18")).toBeTruthy();
    expect(screen.getByText("Deal #4")).toBeTruthy();
    expect(screen.queryByText("Deal #3")).toBeNull();

    // Chart still includes all 18 points and full Min ($100.00) / Max ($117.00)
    const chartEl = screen.getByTestId("chart-surface");
    const parsedOption = JSON.parse(
      chartEl.getAttribute("data-option") ?? "{}",
    ) as {
      data?: Array<{ data: Array<{ y: number }> }>;
      markers?: Array<{ label?: string }>;
    };
    expect(parsedOption.data?.[0]?.data).toHaveLength(18);
    expect(parsedOption.markers?.map((m) => m.label)).toEqual([
      "Max $117.00",
      "Min $100.00",
    ]);

    // Click page 2 on both paginations (left list first, right table second)
    const pageTwoLinks = screen.getAllByText("2");
    expect(pageTwoLinks).toHaveLength(2);

    fireEvent.click(pageTwoLinks[0]);
    expect(
      await screen.findByRole("button", { name: /Watched Item 16/ }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Watched Item 18/ })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Watched Item 1(?!\d)/ }),
    ).toBeNull();

    fireEvent.click(pageTwoLinks[1]);
    expect(await screen.findByText("Deal #3")).toBeTruthy();
    expect(screen.getByText("Deal #1")).toBeTruthy();
    expect(screen.queryByText("Deal #18")).toBeNull();
  });

  it("opens the watch item management drawer and reloads rows when closed", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    let listLoads = 0;
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        listLoads += 1;
        return {
          data: [
            listLoads === 1
              ? ROW_COST
              : { ...ROW_COST, criteria_value: 30, enabled: false },
          ],
        };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    const manageButton = await screen.findByRole("button", {
      name: /Manage alert/,
    });
    expect(screen.queryByTestId("watch-item-drawer")).toBeNull();

    fireEvent.click(manageButton);
    const drawer = await screen.findByTestId("watch-item-drawer");
    expect(drawer.getAttribute("data-item-id")).toBe("item-1");

    fireEvent.click(screen.getByRole("button", { name: "Close drawer" }));
    await waitFor(() => {
      expect(screen.queryByTestId("watch-item-drawer")).toBeNull();
    });
    expect((await screen.findAllByText("Price ≤ $30")).length).toBeGreaterThanOrEqual(1);
    expect(listLoads).toBe(2);
  });

  it("navigates to the news detail page when clicking a chart point or slice", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    await screen.findByTestId("chart-surface");
    expect(latestChartOnPointClick).toBeDefined();

    // Clicking a linePoint with datum.entity
    latestChartOnPointClick?.({
      type: "click",
      target: "linePoint",
      data: { datum: { x: "Jun 2, 2026", y: 85, entity: NEWS[0] } },
    });
    expect(routerPushMock).toHaveBeenCalledWith("/news-detail/news-2");

    // Clicking a lineSlice with points[0].datum.entity
    latestChartOnPointClick?.({
      type: "click",
      target: "lineSlice",
      data: {
        index: 0,
        points: [{ datum: { x: "May 1, 2026", y: 90, entity: NEWS[1] } }],
      },
    });
    expect(routerPushMock).toHaveBeenLastCalledWith("/news-detail/news-1");
  });

  it("includes the news title in the chart tooltip and highlights the matching price history row on hover", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST] };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    await screen.findByTestId("chart-surface");
    const initialOptionRef = latestChartOption;

    // Tooltip formatter renders the escaped news title, site, and effective price
    const html = latestChartOption?.tooltipFormatter?.({
      title: "Jun 2, 2026",
      items: [
        {
          id: "effective-price",
          datum: {
            x: "2026-06-02T00:00:00.000Z",
            y: 85,
            entity: { ...NEWS[0], title: "Newer <Deal> & More" },
          },
        },
      ],
    });
    expect(html).toContain("Newer &lt;Deal&gt; &amp; More");
    expect(html).toContain("Costco");
    expect(html).toContain("$85.00");

    // Hovering a chart point highlights the corresponding row in Price history
    const newerRow = screen.getByRole("link", { name: "Newer deal" }).closest("tr");
    const olderRow = screen.getByRole("link", { name: "Older deal" }).closest("tr");
    expect(newerRow?.getAttribute("data-highlighted")).toBeNull();
    expect(olderRow?.getAttribute("data-highlighted")).toBeNull();

    latestChartOnPointHover?.({
      items: [
        {
          id: "effective-price",
          datum: { x: "2026-05-01T00:00:00.000Z", y: 90, entity: NEWS[1] },
        },
      ],
    });

    await waitFor(() => {
      expect(olderRow?.getAttribute("data-highlighted")).toBe("true");
    });
    expect(newerRow?.getAttribute("data-highlighted")).toBeNull();
    // Hovering must not regenerate chartOption (which would remount the chart)
    expect(latestChartOption).toBe(initialOptionRef);

    // Mouse leaving chart clears the highlight
    latestChartOnPointHover?.(null);
    await waitFor(() => {
      expect(olderRow?.getAttribute("data-highlighted")).toBeNull();
    });
  });
});