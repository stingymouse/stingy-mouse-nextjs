import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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

vi.mock("@/components/charts/echarts-surface", () => ({
  EChartsSurface: ({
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
      <div data-testid="echarts-surface">
        {option ? "chart-rendered" : emptyMessage}
      </div>
    );
  },
}));

vi.mock("antd", () => ({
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
      screen.getByText("Interest and feedback data is not available right now."),
    ).toBeInTheDocument();
  });

  it("builds all five chart options, invokes formatters/colors, and navigates on point clicks", () => {
    render(
      <SiteAnalyticsSection
        title="Amazon"
        stats={{
          site_avg_rating: { _avg: { rating: "8.4" }, _count: "12" },
          site_news_aggr_avg_rating: { _avg: { rating: 7.0 }, _count: 34 },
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
    expect(capturedCharts).toHaveLength(5);

    // 1. Comparison gauge option
    const gaugeOption = capturedCharts[0]?.option as {
      series: Array<{
        detail: { formatter: (value: number) => string };
        itemStyle: { color: (params: { dataIndex: number }) => string };
      }>;
    };
    expect(gaugeOption).toBeTruthy();
    expect(gaugeOption.series[0].detail.formatter(4.2)).toBe("{scoreIcon|} 4.20 (12)");
    expect(gaugeOption.series[0].detail.formatter(3.5)).toBe("{scoreIcon|} 3.50 (34)");
    expect(gaugeOption.series[0].itemStyle.color({ dataIndex: 0 })).toBe("#31b8bb");
    expect(gaugeOption.series[0].itemStyle.color({ dataIndex: 1 })).toBe("#7ea3a9");

    // 2. Rating distribution pie option
    const distOption = capturedCharts[1]?.option as {
      legend: { formatter: (value: string) => string };
      series: Array<{
        itemStyle: { color: (param: { data: { name: string } }) => string };
        emphasis: { label: { formatter: (param: { value: number }) => string } };
      }>;
    };
    expect(distOption).toBeTruthy();
    expect(distOption.legend.formatter("4")).toBe("{score4|}");
    expect(distOption.series[0].itemStyle.color({ data: { name: "1" } })).toBe("#ebf9f9");
    expect(distOption.series[0].itemStyle.color({ data: { name: "2" } })).toBe("#a7e5e5");
    expect(distOption.series[0].itemStyle.color({ data: { name: "3" } })).toBe("#3dc5c5");
    expect(distOption.series[0].itemStyle.color({ data: { name: "4" } })).toBe("#00989b");
    expect(distOption.series[0].itemStyle.color({ data: { name: "5" } })).toBe("#00606b");
    expect(distOption.series[0].itemStyle.color({ data: { name: "6" } })).toBe("#94a3b8");
    expect(distOption.series[0].emphasis.label.formatter({ value: 10 })).toBe("50%");

    // 3. Time scatter option + click handler
    const timeOption = capturedCharts[2]?.option as {
      yAxis: { axisLabel: { formatter: (value: number) => string } };
      series: Array<{ data: Array<{ name: string; value: [string, number, Record<string, unknown>] }> }>;
    };
    expect(timeOption).toBeTruthy();
    expect(timeOption.yAxis.axisLabel.formatter(3.6)).toBe("{score4|}");
    expect(timeOption.series[0].data).toHaveLength(5);

    // Invoke point click with valid and invalid payloads
    capturedCharts[2]?.onPointClick?.({
      data: { value: ["2026-01-10", 5, { pkey: "news 1" }] },
    });
    expect(pushMock).toHaveBeenCalledWith("/news-detail/news%201");

    capturedCharts[2]?.onPointClick?.(null);
    capturedCharts[2]?.onPointClick?.({ data: { value: ["x", 1, null] } });
    expect(pushMock).toHaveBeenCalledTimes(1);

    // 4. Radar option
    const radarOption = capturedCharts[3]?.option as {
      radar: { indicator: Array<{ name: string; max: number }> };
      series: Array<{ data: Array<{ value: number[] }> }>;
    };
    expect(radarOption).toBeTruthy();
    expect(radarOption.radar.indicator.map((entry) => entry.name)).toEqual([
      "Fast Shipping",
      "Easy Return",
      "Good Price",
      "Experience",
    ]);
    expect(radarOption.series[0].data[0].value).toEqual([14, 9, 7, 0]);

    // 5. Interest vs Feedback option
    const interestOption = capturedCharts[4]?.option as {
      series: Array<{
        symbol: (value: [number, number, Record<string, unknown>], params: { dataIndex: number }) => string;
        data: Array<{ symbol: string }>;
      }>;
    };
    expect(interestOption).toBeTruthy();
    expect(
      interestOption.series[0].symbol([9, 320, {}], { dataIndex: 0 }),
    ).toBe("image:///assets/theme-mouse/score/c5.svg");
    expect(
      interestOption.series[0].symbol([0, 0, {}], { dataIndex: 999 }),
    ).toBe("circle");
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

    const gaugeOption = capturedCharts[0]?.option as {
      series: Array<{
        data: Array<{ value: number }>;
        detail: { formatter: (value: number) => string };
      }>;
    };
    expect(gaugeOption.series[0].data[0].value).toBe(3);
    expect(gaugeOption.series[0].data[1].value).toBe(0);
    expect(gaugeOption.series[0].detail.formatter(0)).toBe("{scoreIcon|} 0.00 (0)");

    const distOption = capturedCharts[1]?.option as {
      series: Array<{
        emphasis: { label: { formatter: (param: { value: number }) => string } };
      }>;
    };
    expect(distOption.series[0].emphasis.label.formatter({ value: 0 })).toBe("0%");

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
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
  });

  it("renders news items with all metadata combinations, sorting, crawled toggle, and pagination", () => {
    render(
      <SiteNewsPanel
        entityId="site-1"
        currentNewsPage={2}
        newsList={{
          sort: "popular",
          includeCrawled: true,
          totalCount: 25,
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
              price: 49.5,
              shipping: 5.99,
            },
            {
              pkey: "news-3",
              title: "Minimal Deal",
            },
          ],
        }}
      />,
    );

    // Controls: sort change & auto-posted switch
    expect(screen.getByText("Shown")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Sort"), {
      target: { value: "/site-detail/site-1?includeCrawled=1" },
    });
    expect(pushMock).toHaveBeenCalledWith("/site-detail/site-1?includeCrawled=1", {
      scroll: false,
    });

    fireEvent.click(screen.getByRole("switch", { name: "Auto posted" }));
    expect(pushMock).toHaveBeenCalledWith("/site-detail/site-1?sort=popular", {
      scroll: false,
    });

    // Item 1: image, linked Site & Item, rating, price, shipping
    expect(screen.getByRole("link", { name: "Open Noise Canceling Headphones" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    expect(screen.getByAltText("Noise Canceling Headphones")).toHaveAttribute(
      "src",
      "https://cdn.example.com/headphones.jpg",
    );
    expect(screen.getByRole("link", { name: "Amazon" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByRole("link", { name: "WH-1000XM5" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(screen.getByText("$299.99")).toBeInTheDocument();

    // Item 2: fallback title, No image, unlinked Site & Item spans, view count popularity, shipping
    expect(screen.getByText("News")).toBeInTheDocument();
    expect(screen.getAllByText("No image")).toHaveLength(2);
    expect(screen.getByText("Unlinked Store")).toBeInTheDocument();
    expect(screen.getByText("Unlinked Product")).toBeInTheDocument();
    expect(screen.getByText("420 views")).toBeInTheDocument();
    expect(screen.getByText("$49.50")).toBeInTheDocument();
    expect(screen.getByText("Shipping $5.99")).toBeInTheDocument();

    // Item 3
    expect(screen.getByText("Minimal Deal")).toBeInTheDocument();

    // Pagination
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/site-detail/site-1?sort=popular&includeCrawled=1",
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/site-detail/site-1?page=3&sort=popular&includeCrawled=1",
    );
  });
});
