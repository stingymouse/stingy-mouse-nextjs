import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock, capturedCharts } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  capturedCharts: [] as Array<{
    option: Record<string, unknown> | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
  }>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src, className }: { alt?: string; src?: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    scroll: _scroll,
    replace: _replace,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    scroll?: boolean;
    replace?: boolean;
  }) => {
    void _scroll;
    void _replace;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
    onPointClick,
  }: {
    option: Record<string, unknown> | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
  }) => {
    capturedCharts.push({ option, emptyMessage, onPointClick });
    return (
      <div data-testid="modern-chart-surface">
        {option ? "chart-rendered" : emptyMessage}
      </div>
    );
  },
}));

vi.mock("antd", () => ({
  Input: ({
    value,
    onChange,
    placeholder,
    "aria-label": ariaLabel,
  }: {
    value?: string;
    onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    "aria-label"?: string;
  }) => (
    <input
      type="text"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value ?? ""}
      onChange={onChange}
    />
  ),
  Select: ({
    value,
    onChange,
    options,
    "aria-label": ariaLabel,
  }: {
    value?: string;
    onChange?: (val: string) => void;
    options?: Array<{ value: string; label: string }>;
    "aria-label"?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {(options ?? []).map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  Switch: ({
    checked,
    onChange,
    "aria-label": ariaLabel,
  }: {
    checked?: boolean;
    onChange?: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      checked={Boolean(checked)}
      onChange={(event) => onChange?.(event.target.checked)}
    />
  ),
}));

import { entityListConfig } from "@/lib/stingy-mouse-api";
import { SiteAnalyticsSection } from "./site-analytics-section";
import { SiteNewsPanel } from "./site-news-panel";

describe("SiteAnalyticsSection", () => {
  beforeEach(() => {
    pushMock.mockReset();
    capturedCharts.length = 0;
  });

  it("renders empty states for all five charts when analytics data is absent", () => {
    render(
      <SiteAnalyticsSection
        title="Amazon"
        stats={null}
        countData={null}
        ratingRecords={[]}
        scoreGroup={null}
        analyticsExperiences={null}
      />,
    );

    expect(screen.getByText("Amazon vs. all related news rating")).toBeInTheDocument();
    expect(screen.getByText("Amazon Rating Detail")).toBeInTheDocument();
    expect(screen.getByText("Views: 0")).toBeInTheDocument();
    expect(screen.getByText("Comparison data is not available right now.")).toBeInTheDocument();
    expect(screen.getByText("Rating distribution is not available right now.")).toBeInTheDocument();
    expect(
      screen.getByText("News rating activity over time is not available right now."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Top experience themes are not available right now."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Store and deal experience comparison data is not available yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Interest and feedback data is not available right now."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No ranked deal records are available for this store yet."),
    ).toBeInTheDocument();
  });

  it("builds all five chart options, invokes formatters/colors, and navigates on point clicks", () => {
    render(
      <SiteAnalyticsSection
        title="Amazon"
        stats={{
          site_avg_rating: { _avg: { rating: "8.4" }, _count: "12" },
          site_news_aggr_avg_rating: { _avg: { rating: 7.0 }, _count: 34 },
          site_top_exps: [{ name: "Fast Shipping", _count: 10 }],
          site_news_top_exps: [{ name: "Fast Shipping", _count: 4 }, { name: "Hot Deal", _count: 8 }],
        }}
        countData={{ count: "1500" }}
        scoreGroup={{
          avg: { _avg: { rating: 8.6 }, _count: 20 },
          group: [
            { rating: 2, _count: 1 },
            { rating: 4, _count: 2 },
            { rating: 6, _count: 3 },
            { rating: 8, _count: 6 },
            { rating: 10, _count: 8 },
            { rating: 12, _count: "invalid" },
          ],
        }}
        ratingRecords={[
          {
            pkey: "news-1",
            title: "Prime Deal",
            updated_at: "2026-01-10T12:00:00.000Z",
            rating: { _avg: { rating: 10 }, _count: 9 },
            page_view: 320,
          },
          {
            pkey: "news-2",
            created_at: "2026-01-05T12:00:00.000Z",
            rating: { _avg: { rating: 2 }, _count: 2 },
            page_view: "100",
          },
          {
            pkey: "news-3",
            updated_at: "not-a-date",
            created_at: "2026-01-08T00:00:00.000Z",
            rating: { _avg: { rating: 4.4 } },
          },
          {
            pkey: "news-4",
            updated_at: "2026-01-09T00:00:00.000Z",
            rating: { _avg: { rating: 6.4 }, _count: 5 },
            page_view: 150,
          },
          {
            pkey: "news-5",
            updated_at: "2026-01-11T00:00:00.000Z",
            rating: { _avg: { rating: 8.2 }, _count: 4 },
            page_view: 200,
          },
          {
            pkey: "news-6",
            title: "Unrated Record",
            updated_at: "2026-01-12T00:00:00.000Z",
            rating: null,
          },
        ]}
        analyticsExperiences={{
          self: null,
          all: [
            { name: "Fast Shipping", _count: 14 },
            { name: "Easy Return", _count: { experience_id: 9 } },
            { name: "Good Price", _count: { _all: "7" } },
            { _count: {} },
          ],
        }}
      />,
    );

    expect(screen.getByText("Views: 1,500")).toBeInTheDocument();
    expect(capturedCharts).toHaveLength(6);

    // 1. Comparison signal radial-bar option
    const radialOption = capturedCharts[0]?.option as {
      chart: string;
      data: Array<{ id: string; data: Array<{ x: string; y: number }> }>;
    };
    expect(radialOption.chart).toBe("radial-bar");
    expect(radialOption.data).toHaveLength(2);
    expect(radialOption.data[0].data[0].y).toBe(4.2);
    expect(radialOption.data[1].data[0].y).toBe(3.5);

    // 2. Rating distribution pie option
    const distOption = capturedCharts[1]?.option as {
      chart: string;
      data: Array<{ label: string; value: number; color?: string }>;
    };
    expect(distOption.chart).toBe("pie");
    const colorByScore = Object.fromEntries(
      distOption.data.map((entry) => [entry.label, entry.color]),
    );
    expect(colorByScore["1"]).toBe("#ebf9f9");
    expect(colorByScore["2"]).toBe("#a7e5e5");
    expect(colorByScore["3"]).toBe("#3dc5c5");
    expect(colorByScore["4"]).toBe("#00989b");
    expect(colorByScore["5"]).toBe("#00606b");

    // 3. Time scatter option + click handler
    const timeOption = capturedCharts[2]?.option as {
      chart: string;
      xScale?: { min?: number; max?: number; nice?: boolean; tickCount?: number };
      formatXTick?: (value: number) => string;
      formatYTick?: (value: number) => string;
      xCrosshair?: {
        formatX: (value: number) => string;
        formatY: (value: number) => string;
      };
      data: Array<{ data: Array<{ x: number; y: number; entity?: unknown }> }>;
    };
    expect(timeOption.chart).toBe("scatter");
    expect(timeOption.data[0].data).toHaveLength(5);
    expect(timeOption.xScale).toMatchObject({ nice: false });
    expect(timeOption.formatXTick?.(timeOption.data[0].data[0].x)).toBe("Jan 5, 2026");
    expect(timeOption.formatYTick?.(4.5)).toBe("4.5");
    expect(timeOption.xCrosshair?.formatX(timeOption.data[0].data[0].x)).toBe("Jan 5, 2026");
    expect(timeOption.xCrosshair?.formatY(4.5)).toBe("4.50 / 5");

    // Invoke point click with valid and invalid payloads
    capturedCharts[2]?.onPointClick?.({
      data: { entity: { pkey: "news 1" } },
    });
    expect(pushMock).toHaveBeenCalledWith("/news-detail/news%201");

    capturedCharts[2]?.onPointClick?.(null);
    capturedCharts[2]?.onPointClick?.({ data: { entity: null } });
    expect(pushMock).toHaveBeenCalledTimes(1);

    // 4. Radar option
    const radarOption = capturedCharts[3]?.option as {
      chart: string;
      indexBy: string;
      data: Array<Record<string, unknown>>;
    };
    expect(radarOption.chart).toBe("radar");
    expect(radarOption.data.map((row) => row.metric)).toEqual([
      "Fast Shipping",
      "Easy Return",
      "Good Price",
      "Experience",
    ]);
    expect(radarOption.data.map((row) => row.count)).toEqual([14, 9, 7, 0]);

    // 5. Store vs. Deal experience comparison grouped bar chart
    const expComparisonOption = capturedCharts[4]?.option as {
      chart: string;
      keys: string[];
      data: Array<Record<string, unknown>>;
    };
    expect(expComparisonOption.chart).toBe("bar");
    expect(expComparisonOption.keys).toEqual(["Store", "Deals"]);
    expect(expComparisonOption.data).toEqual([
      { label: "Fast Shipping", Store: 10, Deals: 4 },
      { label: "Hot Deal", Store: 0, Deals: 8 },
    ]);

    // 6. Interest vs Feedback option
    const interestOption = capturedCharts[5]?.option as {
      chart: string;
      data: Array<{ data: Array<{ x: number; y: number }> }>;
    };
    expect(interestOption.chart).toBe("scatter");
    expect(interestOption.data[0].data.length).toBeGreaterThan(0);

    // Top Performing Deals leaderboard toggle
    expect(screen.getByRole("link", { name: "Prime Deal" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    fireEvent.click(screen.getByRole("button", { name: "Most Viewed" }));
    expect(screen.getByRole("button", { name: "Most Viewed" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("handles partial stats and zero-total rating distribution safely", () => {
    render(
      <SiteAnalyticsSection
        title="Target"
        stats={{
          site_avg_rating: { _avg: { rating: 6 } },
        }}
        countData={{ count: "not-a-number" }}
        ratingRecords={[{ pkey: "n1", rating: { _avg: { rating: "bad" } } }]}
        scoreGroup={{
          avg: { _avg: {} },
          group: [{ rating: 4, _count: 0 }],
        }}
        analyticsExperiences={{ self: null, all: [] }}
      />,
    );

    const radialOption = capturedCharts[0]?.option as {
      chart: string;
      data: Array<{ data: Array<{ y: number }> }>;
    };
    expect(radialOption.chart).toBe("radial-bar");
    expect(radialOption.data[0].data[0].y).toBe(3);
    expect(radialOption.data[1].data[0].y).toBe(0);

    // Zero-count rating tiers produce no pie slices
    expect(capturedCharts[1]?.option).toBeNull();

    // Time scatter has no valid dated+rated points so it is null
    expect(capturedCharts[2]?.option).toBeNull();
  });
});

describe("SiteNewsPanel", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("renders empty state and default controls when newsList is null", () => {
    render(<SiteNewsPanel entityId="site-1" newsList={null} currentNewsPage={1} />);

    expect(
      screen.getByText("No site news is available for this view yet."),
    ).toBeInTheDocument();
    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Pagination" })).queryByRole("link"))
      .not.toBeInTheDocument();
  });

  it("renders compact news rows, sorting, crawled toggle, and numbered pagination", () => {
    const pageSize = entityListConfig.news.pageSize;
    const totalCount = pageSize * 2 + 5;
    render(
      <SiteNewsPanel
        entityId="site-1"
        currentNewsPage={2}
        newsList={{
          sort: "popular",
          includeCrawled: true,
          totalCount,
          items: [
            {
              pkey: "news-1",
              title: "Noise Canceling Headphones",
              media: ["https://cdn.example.com/headphones.jpg"],
              created_at: new Date().toISOString(),
              Site: { pkey: "site-1", name: "Amazon" },
              Item: { pkey: "item-1", name: "WH-1000XM5" },
              rating: { _avg: { rating: 9 }, _count: 15 },
              price: 299.99,
              shipping: 0,
            },
            {
              pkey: "news-2",
              Site: { name: "Unlinked Store" },
              Item: { name: "Unlinked Product" },
              count: 420,
              price: "49.50",
              shipping: 5.99,
            },
            {
              title: "Unlinked Deal",
              price: " ",
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Shown")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Most Viewed", selected: true })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Sort"), {
      target: { value: "/site-detail/site-1/news?includeCrawled=1" },
    });
    expect(pushMock).toHaveBeenCalledWith("/site-detail/site-1/news?includeCrawled=1", {
      scroll: false,
    });

    fireEvent.click(screen.getByRole("switch", { name: "Auto posted" }));
    expect(pushMock).toHaveBeenCalledWith("/site-detail/site-1/news?sort=popular", {
      scroll: false,
    });

    const table = within(screen.getByRole("table", { name: "Related News" }));
    expect(table.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Title",
      "Item",
      "Price",
    ]);
    expect(table.getByRole("link", { name: "Noise Canceling Headphones" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    expect(table.getByRole("link", { name: "WH-1000XM5" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(table.getByText("$299.99")).toBeInTheDocument();
    expect(table.queryByRole("img")).not.toBeInTheDocument();
    expect(table.getByRole("link", { name: "News" })).toHaveAttribute(
      "href",
      "/news-detail/news-2",
    );
    expect(table.getByText("Unlinked Product")).toBeInTheDocument();
    expect(table.queryByRole("link", { name: "Unlinked Product" })).not.toBeInTheDocument();
    expect(table.getByText("$49.50")).toBeInTheDocument();
    const unlinkedRow = within(table.getByRole("row", { name: "Unlinked Deal — —" }));
    expect(unlinkedRow.queryByRole("link")).not.toBeInTheDocument();

    const pagination = within(screen.getByRole("navigation", { name: "Pagination" }));
    expect(pagination.getByText(/deals · Page 2 of 3/)).toHaveTextContent(
      `${totalCount} deals · Page 2 of 3`,
    );
    expect(pagination.getByText("2")).toHaveAttribute("aria-current", "page");
    expect(pagination.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/site-detail/site-1/news?sort=popular&includeCrawled=1",
    );
    expect(pagination.getByRole("link", { name: "3" })).toHaveAttribute(
      "href",
      "/site-detail/site-1/news?page=3&sort=popular&includeCrawled=1",
    );
    expect(pagination.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(pagination.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
  });

  it("offers the next page number after a full page when the total is unavailable", () => {
    render(
      <SiteNewsPanel
        entityId="site-1"
        currentNewsPage={1}
        newsList={{
          sort: "created_at",
          includeCrawled: false,
          totalCount: null,
          items: Array.from({ length: entityListConfig.news.pageSize }, (_, index) => ({
            pkey: `news-${index}`,
          })),
        }}
      />,
    );

    const pagination = within(screen.getByRole("navigation", { name: "Pagination" }));
    expect(pagination.getByText("Page 1")).toBeInTheDocument();
    expect(pagination.getByRole("link", { name: "2" })).toHaveAttribute("href", "/site-detail/site-1/news?page=2");
  });
});
