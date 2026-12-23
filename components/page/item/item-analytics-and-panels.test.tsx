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
  Checkbox: ({
    checked,
    onChange,
    children,
  }: {
    checked?: boolean;
    onChange?: (event: { target: { checked: boolean } }) => void;
    children?: React.ReactNode;
  }) => (
    <label>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
      />
      {children}
    </label>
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

import { ItemAnalyticsSection } from "./item-analytics-section";
import {
  ItemNewsPanel,
  ItemResourcesPanel,
  buildItemPath,
} from "./item-detail-panels";

describe("ItemAnalyticsSection", () => {
  beforeEach(() => {
    pushMock.mockReset();
    capturedCharts.length = 0;
  });

  it("renders empty states when entity and analytics are empty", () => {
    render(
      <ItemAnalyticsSection
        entity={null}
        analytics={{
          itemStats: null,
          brandStats: null,
          pricingRecords: [],
        }}
      />,
    );

    expect(screen.getByText("Item Pricing")).toBeInTheDocument();
    expect(screen.getByText("Latest Price")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Brand rating|Lowest Price|Latest Price/ })).not.toBeInTheDocument();
    expect(
      screen.getByText("Rating comparison is not available for this item yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Pricing analytics are not available for this item yet."),
    ).toBeInTheDocument();
  });

  it("builds the comparison and pricing charts, handles clicks, and toggles average/prediction", () => {
    render(
      <ItemAnalyticsSection
        entity={{
          pkey: "item-1",
          name: "MacBook Pro",
          Item_family: { Brand: { pkey: "brand-1", name: "Apple" } },
        }}
        analytics={{
          itemStats: {
            objective: { _avg: { rating: 8.8 } },
            _count: 18,
          },
          brandStats: {
            brand_avg_rating: {
              _avg: { rating: 8.2 },
              _count: 100,
            },
          },
          pricingRecords: [
            {
              pkey: "news-p2",
              start_time: "2026-01-20T00:00:00.000Z",
              price: "1899",
              shipping: "20",
              incentive_amount: 50,
            },
            {
              pkey: "news-p1",
              created_at: "2026-01-01T00:00:00.000Z",
              price: 1999,
              shipping: 0,
              incentive_amount: "not-a-number",
            },
            {
              pkey: "news-p3",
              start_time: "2026-01-10T00:00:00.000Z",
              price: 1850,
            },
            {
              pkey: "news-p-invalid",
              start_time: "bad-date",
              price: 1000,
            },
            {
              pkey: "news-p-unpriced",
              created_at: "2026-01-21T00:00:00.000Z",
              price: null,
            },
            {
              pkey: "news-p-archived",
              created_at: "2026-01-22T00:00:00.000Z",
              archived: true,
              price: 1,
            },
          ],
        }}
      />,
    );

    expect(screen.queryByRole("heading", { name: "Pricing and brand context for this item." })).not.toBeInTheDocument();
    expect(screen.getByText("Average Price")).toBeInTheDocument();
    expect(screen.queryByText("Item Rating")).not.toBeInTheDocument();
    expect(screen.queryByText("Brand Rating")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lowest Price.*\$1,850/ })).toHaveAttribute(
      "href",
      "/news-detail/news-p3",
    );
    expect(screen.getByRole("link", { name: /Latest Price.*\$1,869.*Jan 20, 2026/ })).toHaveAttribute(
      "href",
      "/news-detail/news-p2",
    );
    expect(screen.getByText("MacBook Pro Pricing")).toBeInTheDocument();

    expect(screen.queryByRole("heading", { name: "Latest Price Updates From This Brand" })).not.toBeInTheDocument();
    expect(capturedCharts).toHaveLength(2);

    // 1. Rating comparison on the same five-star arc as news detail.
    expect(capturedCharts[0]?.option).toMatchObject({
      chart: "radial-bar",
      minValue: 0,
      maxValue: 5,
      startAngle: 0,
      endAngle: 270,
      data: [
        { id: "Item rating", data: [{ x: "Item rating", y: 4.4, color: "var(--sm-accent-ocean)" }] },
        { id: "Brand rating", data: [{ x: "Brand rating", y: 4.1, color: "var(--sm-accent-amber)" }] },
      ],
    });
    const ratings = within(screen.getByRole("list", { name: "Rating comparison values" }));
    expect(ratings.getByText("4.40 / 5")).toBeVisible();
    expect(ratings.getByText("4.10 / 5")).toBeVisible();
    expect(ratings.getByRole("link", { name: /Brand rating.*Apple.*4\.10 \/ 5/ })).toHaveAttribute(
      "href",
      "/brand-detail/brand-1",
    );

    // 2. Pricing scatter + average marker + prediction series
    const initialPricing = capturedCharts[1]?.option as {
      chart: string;
      markers?: Array<{ id: string }>;
      data: Array<{ id: string }>;
    };
    expect(initialPricing.chart).toBe("scatter");
    expect(initialPricing.data).toHaveLength(2);
    expect(initialPricing.markers?.map((m) => m.id)).toContain("average");

    capturedCharts[1]?.onPointClick?.({ data: { entity: { pkey: "news-p1" } } });
    expect(pushMock).toHaveBeenCalledWith("/news-detail/news-p1");
    capturedCharts[1]?.onPointClick?.(null);
    capturedCharts[1]?.onPointClick?.({ data: { entity: null } });
    expect(pushMock).toHaveBeenCalledTimes(1);

    // Toggle average off
    capturedCharts.length = 0;
    fireEvent.click(screen.getByLabelText("Show average pricing"));
    const noAveragePricing = capturedCharts[1]?.option as {
      markers?: Array<{ id: string }>;
      data: Array<{ id: string }>;
    };
    expect(noAveragePricing.markers ?? []).toHaveLength(0);
    expect(noAveragePricing.data).toHaveLength(2);

    // Toggle prediction off
    capturedCharts.length = 0;
    fireEvent.click(screen.getByLabelText("Show price prediction"));
    const noPredictionPricing = capturedCharts[1]?.option as {
      data: Array<{ id: string }>;
    };
    expect(noPredictionPricing.data).toHaveLength(1);
  });

  it("labels an unrated brand N/A and charts it at zero", () => {
    render(
      <ItemAnalyticsSection
        entity={{ name: "Tablet", Brand: { pkey: "apple", name: "Apple" } }}
        analytics={{
          itemStats: { objective: { _avg: { rating: 8 } } },
          brandStats: { brand_avg_rating: { _avg: { rating: null } } },
          pricingRecords: [],
        }}
      />,
    );

    const ratings = within(screen.getByRole("list", { name: "Rating comparison values" }));
    const brandRow = ratings.getByText("Brand rating").closest("li");
    expect(brandRow).toHaveTextContent("Apple");
    expect(brandRow).toHaveTextContent("N/A");
    expect(ratings.getByRole("link", { name: /Brand rating.*Apple.*N\/A/ })).toHaveAttribute(
      "href",
      "/brand-detail/apple",
    );
    expect(capturedCharts[0]?.option).toMatchObject({
      chart: "radial-bar",
      data: [
        { id: "Item rating", data: [{ y: 4 }] },
        { id: "Brand rating", data: [{ y: 0 }] },
      ],
    });
  });

  it.each([
    { itemStats: null, label: "N/A" },
    { itemStats: { _avg: { rating: 0 } }, label: "0 / 5" },
  ])("charts an item at zero while its rating row reads $label", ({ itemStats, label }) => {
    render(
      <ItemAnalyticsSection
        entity={{ pkey: "course-1", name: "Sample course" }}
        analytics={{ itemStats, brandStats: null, pricingRecords: [] }}
      />,
    );

    const ratings = within(screen.getByRole("list", { name: "Rating comparison values" }));
    const itemRow = ratings.getByText("Item rating").closest("li");
    expect(itemRow).toHaveTextContent("Sample course");
    expect(itemRow).toHaveTextContent(label);
    expect(capturedCharts[0]?.option).toMatchObject({
      chart: "radial-bar",
      data: [{ id: "Item rating", data: [{ y: 0 }] }],
    });
  });

  it("plots available ratings and handles a single pricing point", () => {
    const ratings: Array<[number, string]> = [
      [-1, "/assets/theme-mouse/score/a1.svg"],
      [1.2, "/assets/theme-mouse/score/b1.svg"],
      [2.2, "/assets/theme-mouse/score/c1.svg"],
      [3.2, "/assets/theme-mouse/score/b2.svg"],
      [4.2, "/assets/theme-mouse/score/c2.svg"],
      [5.2, "/assets/theme-mouse/score/b3.svg"],
      [6.2, "/assets/theme-mouse/score/c3.svg"],
      [7.2, "/assets/theme-mouse/score/b4.svg"],
      [8.2, "/assets/theme-mouse/score/c4.svg"],
      [9.2, "/assets/theme-mouse/score/b5.svg"],
      [10, "/assets/theme-mouse/score/c5.svg"],
    ];

    for (const [rawRating] of ratings) {
      capturedCharts.length = 0;
      const { unmount } = render(
        <ItemAnalyticsSection
          entity={{ pkey: "item-1", name: "Gadget" }}
          analytics={{
            itemStats: { _avg: { rating: rawRating }, _count: Number.NaN },
            brandStats: null,
            pricingRecords: [
              { pkey: "p1", created_at: "2026-01-01T00:00:00.000Z", price: 50 },
            ],
          }}
        />,
      );

      expect(capturedCharts[0]?.option).toMatchObject({
        chart: "radial-bar",
        data: [{ id: "Item rating", data: [{ x: "Item rating", y: rawRating / 2 }] }],
      });
      const ratings = within(screen.getByRole("list", { name: "Rating comparison values" }));
      expect(ratings.queryByText("Brand rating")).not.toBeInTheDocument();

      // Single pricing point has scatter only (no prediction series)
      const pricingOption = capturedCharts[1]?.option as {
        data: Array<{ id: string }>;
      };
      expect(pricingOption.data).toHaveLength(1);
      unmount();
    }
  });
});

describe("buildItemPath", () => {
  it("builds normalized overview, tab, and paginated news paths", () => {
    expect(buildItemPath("item 1", "overview")).toBe("/item-detail/item%201");
    expect(buildItemPath("item-1", "discussion")).toBe("/item-detail/item-1");
    expect(buildItemPath("item-1", "analytics")).toBe("/item-detail/item-1/analytics");
    expect(buildItemPath("item-1", "resources")).toBe("/item-detail/item-1/resources");
    expect(buildItemPath("item-1", "news")).toBe("/item-detail/item-1/news");
    expect(buildItemPath("item-1", "news", 3, "popular", true)).toBe(
      "/item-detail/item-1/news?page=3&sort=popular&includeCrawled=1",
    );
  });
});

describe("ItemResourcesPanel", () => {
  it("renders empty states when latestNews, resources, and ebayCards are empty", () => {
    render(
      <ItemResourcesPanel
        entityId="item-1"
        latestNews={null}
        latestNewsId=""
        latestNewsPrice={null}
        latestNewsUpdated={null}
        resources={[]}
        ebayCards={[]}
      />,
    );

    expect(
      screen.getByText("No additional resources are attached to this item yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Similar listings are not available right now."),
    ).toBeInTheDocument();
  });

  it("renders latest news, useful links, and eBay listing cards with varied price/image shapes", () => {
    render(
      <ItemResourcesPanel
        entityId="item-1"
        latestNews={{ pkey: "news-1", title: "Holiday Discount" }}
        latestNewsId="news-1"
        latestNewsPrice="$199.00"
        latestNewsUpdated="2 days ago"
        resources={[
          { title: "Official Spec Sheet", link: "https://example.com/specs" },
        ]}
        ebayCards={[
          {
            title: "Mint Condition",
            itemWebUrl: "https://ebay.example/1",
            image: { imageUrl: " https://cdn.ebay.example/1.jpg " },
            price: { value: "120.00" },
            shippingOptions: [{ shippingCost: { value: 0 } }],
          },
          {
            title: "Open Box",
            itemWebUrl: "https://ebay.example/2",
            media: ["https://cdn.ebay.example/2.jpg"],
            price: { value: 95 },
            shippingOptions: [{ shippingCost: { value: "8.50" } }],
          },
          {
            price: "$45",
          },
          {
            title: "Unsafe Link Listing",
            itemWebUrl: "javascript:alert(1)",
          },
          {
            title: "Unpriced Listing",
            itemWebUrl: "https://ebay.example/4",
          },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "Holiday Discount" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    expect(screen.getByText("$199.00")).toBeInTheDocument();
    expect(screen.getByText("2 days ago")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "More Related News..." })).toHaveAttribute(
      "href",
      "/item-detail/item-1/news",
    );
    expect(screen.getByRole("link", { name: "Official Spec Sheet" })).toHaveAttribute(
      "href",
      "https://example.com/specs",
    );

    expect(screen.getByAltText("Mint Condition")).toHaveAttribute(
      "src",
      "https://cdn.ebay.example/1.jpg",
    );
    expect(screen.getByText("120.00 + Free Shipping")).toBeInTheDocument();
    expect(screen.getByText("95 + 8.50")).toBeInTheDocument();
    expect(screen.getByText("$45")).toBeInTheDocument();
    expect(screen.getAllByText("No image")).toHaveLength(3);
    expect(screen.getByTitle("Listing 3").tagName).toBe("DIV");
    expect(screen.getByTitle("Listing 3")).not.toHaveAttribute("href");
    expect(screen.getByTitle("Unsafe Link Listing").tagName).toBe("DIV");
    expect(screen.getByTitle("Unsafe Link Listing")).not.toHaveAttribute("href");
  });
});

describe("ItemNewsPanel", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("renders empty state when newsList is null", () => {
    render(<ItemNewsPanel entityId="item-1" newsList={null} currentNewsPage={1} />);

    expect(
      screen.getByText("No related news is available for this item right now."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: /related news/i })).not.toBeInTheDocument();
    const pagination = within(screen.getByRole("navigation", { name: "Pagination" }));
    expect(pagination.getByText("Page 1")).toBeInTheDocument();
    expect(pagination.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows title, site, and price in a table with sort controls and pagination", () => {
    render(
      <ItemNewsPanel
        entityId="item-1"
        currentNewsPage={2}
        newsList={{
          sort: "popular",
          includeCrawled: true,
          totalCount: 25,
          items: [
            {
              pkey: "news-1",
              title: "Best Buy Flash Sale",
              media: ["https://cdn.example/sale.jpg"],
              created_at: new Date().toISOString(),
              Site: { pkey: "site-1", name: "Best Buy" },
              rating: { _avg: { rating: 8 }, _count: 10 },
              count: "88",
              price: 149.99,
              shipping: 4.99,
            },
            {
              Site: { name: "No ID Store" },
            },
            {
              pkey: "news-3",
              title: "Bare News",
            },
          ],
        }}
      />,
    );

    const sort = screen.getByRole("combobox", { name: "Sort" });
    expect(within(sort).getByRole("option", { name: "Newest First" })).toHaveValue(
      "/item-detail/item-1/news?includeCrawled=1",
    );
    expect(within(sort).getByRole("option", { name: "Most Viewed", selected: true })).toHaveValue(
      "/item-detail/item-1/news?sort=popular&includeCrawled=1",
    );
    fireEvent.change(sort, {
      target: { value: "/item-detail/item-1/news?includeCrawled=1" },
    });
    expect(pushMock).toHaveBeenCalledWith(
      "/item-detail/item-1/news?includeCrawled=1",
      { scroll: false },
    );

    fireEvent.click(screen.getByRole("switch", { name: "Auto posted" }));
    expect(pushMock).toHaveBeenCalledWith(
      "/item-detail/item-1/news?sort=popular",
      { scroll: false },
    );

    const table = within(screen.getByRole("table", { name: /related news/i }));
    expect(table.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Title",
      "Site",
      "Price",
    ]);

    const sale = within(table.getByRole("row", { name: /Best Buy Flash Sale/ }));
    expect(sale.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Best Buy Flash Sale",
      "Best Buy",
      "$149.99",
    ]);
    expect(sale.getByRole("link", { name: "Best Buy Flash Sale" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    expect(sale.getByRole("link", { name: "Best Buy" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(table.queryByRole("img")).not.toBeInTheDocument();

    const unlinked = within(table.getByRole("row", { name: /No ID Store/ }));
    expect(unlinked.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "News",
      "No ID Store",
      "—",
    ]);
    expect(unlinked.queryByRole("link")).not.toBeInTheDocument();
    const bare = within(table.getByRole("row", { name: /Bare News/ }));
    expect(bare.getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["Bare News", "—", "—"]);

    const paginationNav = screen.getByRole("navigation", { name: "Pagination" });
    const pagination = within(paginationNav);
    expect(paginationNav).toHaveTextContent("25 deals · Page 2 of 3");
    expect(pagination.getByText("2")).toHaveAttribute("aria-current", "page");
    expect(pagination.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/item-detail/item-1/news?sort=popular&includeCrawled=1",
    );
    expect(pagination.getByRole("link", { name: "3" })).toHaveAttribute(
      "href",
      "/item-detail/item-1/news?page=3&sort=popular&includeCrawled=1",
    );
    expect(pagination.getAllByRole("link")).toHaveLength(2);
  });

  it("handles last page with totalCount and full-page fallback when totalCount is null", () => {
    const { rerender } = render(
      <ItemNewsPanel
        entityId="item-1"
        currentNewsPage={2}
        newsList={{
          sort: "created_at",
          includeCrawled: false,
          totalCount: 15,
          items: [{ pkey: "n1", title: "Last Page Item" }],
        }}
      />,
    );

    const lastPageNav = screen.getByRole("navigation", { name: "Pagination" });
    const lastPage = within(lastPageNav);
    expect(lastPageNav).toHaveTextContent("15 deals · Page 2 of 2");
    expect(lastPage.getByText("2")).toHaveAttribute("aria-current", "page");
    expect(lastPage.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/item-detail/item-1/news",
    );
    expect(lastPage.getAllByRole("link")).toHaveLength(1);

    rerender(
      <ItemNewsPanel
        entityId="item-1"
        currentNewsPage={1}
        newsList={{
          sort: "created_at",
          includeCrawled: false,
          totalCount: null,
          items: Array.from({ length: 10 }, (_, idx) => ({
            pkey: `n-${idx}`,
            title: `Deal ${idx}`,
          })),
        }}
      />,
    );

    const unknownTotal = within(screen.getByRole("navigation", { name: "Pagination" }));
    expect(unknownTotal.getByText("Page 1")).toBeInTheDocument();
    expect(unknownTotal.getByText("1")).toHaveAttribute("aria-current", "page");
    expect(unknownTotal.getByRole("link", { name: "2" })).toHaveAttribute(
      "href",
      "/item-detail/item-1/news?page=2",
    );
    expect(unknownTotal.getAllByRole("link")).toHaveLength(1);
  });
});
