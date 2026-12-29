import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LocaleProvider } from "@/components/providers/locale-provider";

const { capturedCharts } = vi.hoisted(() => ({
  capturedCharts: [] as Array<{
    option: Record<string, unknown> | null;
    emptyMessage?: string;
  }>,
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
  }: {
    option: Record<string, unknown> | null;
    emptyMessage?: string;
  }) => {
    capturedCharts.push({ option, emptyMessage });
    return (
      <div data-testid="modern-chart-surface">
        {option ? "chart-rendered" : emptyMessage}
      </div>
    );
  },
}));

vi.mock("@/components/page/brand/brand-family-tree", () => ({
  BrandFamilyTree: ({
    entityId,
    selectedFamilyId,
  }: {
    entityId: string;
    selectedFamilyId: string | null;
  }) => (
    <div data-testid="brand-family-tree">
      tree:{entityId}:{selectedFamilyId ?? "none"}
    </div>
  ),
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
    onChange?: (nextValue: string) => void;
    options?: Array<{ value: string; label: string }>;
    "aria-label"?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {(options ?? []).map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
  Collapse: ({
    activeKey,
    defaultActiveKey,
    items,
  }: {
    activeKey?: string[];
    defaultActiveKey?: string[];
    items?: Array<{ key: string; label: React.ReactNode; children: React.ReactNode }>;
  }) => (
    <div
      data-testid="antd-collapse"
      data-active-key={(activeKey ?? defaultActiveKey ?? []).join(",")}
    >
      {(items ?? []).map((item) => (
        <section key={item.key} data-collapse-key={item.key}>
          <h4>{item.label}</h4>
          <div>{item.children}</div>
        </section>
      ))}
    </div>
  ),
}));

import { BrandAnalyticsSection } from "./brand-analytics-section";
import { BrandInfoPanel } from "./brand-info-panel";
import { BrandItemCardGrid } from "./brand-item-card-grid";

describe("BrandAnalyticsSection", () => {
  beforeEach(() => {
    capturedCharts.length = 0;
  });

  it("renders N/A metrics and empty states when stats, views, and rated items are absent", () => {
    render(
      <BrandAnalyticsSection
        title="Apple"
        stats={null}
        countData={null}
        latestRatedItems={[]}
      />,
    );

    expect(screen.getAllByText("N/A")).toHaveLength(4);
    expect(screen.getAllByText("0").length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText("Brand comparison data is not available yet for this record."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No experience trend data is available for this brand yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Brand rating distribution is not available yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No recently rated items are available for this brand yet."),
    ).toBeInTheDocument();
  });

  it("renders populated KPIs, builds chart options, and renders the recently rated items table", () => {
    render(
      <BrandAnalyticsSection
        title="Apple"
        stats={{
          brand_avg_rating: { _avg: { rating: 8.8 } },
          brand_item_aggr_avg_rating: { _avg: { rating: "8.2" } },
          brand_top_exps: [{ name: "Build Quality", _count: 14 }],
          brand_item_top_exps: [
            { name: "Build Quality", _count: { experience_id: 22 } },
            { name: "Battery Life", _count: 11 },
          ],
        }}
        countData={{ count: 12345 }}
        scoreGroup={{
          avg: { _avg: { rating: 8.8 }, _count: 10 },
          group: [
            { rating: 8, _count: 4 },
            { rating: 10, _count: 6 },
          ],
        }}
        latestRatedItems={[
          {
            pkey: "rate-1",
            updated_at: "2026-01-15T00:00:00.000Z",
            Entity: {
              Item: {
                pkey: "item-1",
                name: "MacBook Air M4",
                year: 2025,
                Item_family: { name: "MacBook" },
              },
            },
          },
          {
            Entity: {
              Item: {
                name: "iPad Mini",
                year: "2024",
              },
            },
          },
          {
            Entity: {},
          },
        ]}
      />,
    );

    expect(screen.getByText("4.40")).toBeInTheDocument();
    expect(screen.getByText("4.10")).toBeInTheDocument();
    expect(screen.getByText("-0.30")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("12,345")).toBeInTheDocument();
    expect(screen.getAllByText("3").length).toBeGreaterThanOrEqual(1);

    expect(capturedCharts).toHaveLength(4);
    const comparisonOption = capturedCharts[0]?.option as {
      chart: string;
      data: Array<{ id: string; data: Array<{ x: string; y: number }> }>;
    };
    expect(comparisonOption.chart).toBe("radial-bar");
    expect(comparisonOption.data.map((row) => row.id)).toEqual([
      "Brand Rating",
      "Related Item Rating",
    ]);
    expect(comparisonOption.data.map((row) => row.data[0]?.y)).toEqual([4.4, 4.1]);

    expect(capturedCharts[1]?.option).toBeTruthy();
    expect((capturedCharts[2]?.option as { chart: string })?.chart).toBe("pie");
    expect((capturedCharts[3]?.option as { chart: string })?.chart).toBe("bar");

    expect(screen.getByRole("link", { name: "MacBook Air M4" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(screen.getByText("MacBook")).toBeInTheDocument();
    expect(screen.getByText("2025")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "iPad Mini" })).toHaveAttribute(
      "href",
      "/item-detail/item-2",
    );
    expect(screen.getByText("2024")).toBeInTheDocument();
    expect(screen.getAllByText("Unknown").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(3);
  });
});

describe("BrandInfoPanel", () => {
  it("renders empty family state when no families exist", () => {
    render(
      <BrandInfoPanel
        entityId="brand-1"
        families={[]}
        popularItems={[]}
        latestItems={[]}
      />,
    );

    expect(
      screen.getByText("No product families are available for this brand yet."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("brand-family-tree")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Family items" })).not.toBeInTheDocument();
  });

  it("shows one unselected tree and lets users switch between popular/latest products and grid/list views on General", () => {
    window.localStorage.clear();
    render(
      <BrandInfoPanel
        entityId="brand-1"
        families={[{ pkey: "fam-1", name: "MacBook" }]}
        popularItems={[{ pkey: "item-popular", name: "MacBook Pro" }]}
        latestItems={[{ pkey: "item-latest", name: "MacBook Air" }]}
      />,
    );

    const overview = screen.getByRole("region", { name: "Brand overview" });
    const familyRegion = within(within(overview).getByRole("region", { name: "Product families" }));
    expect(familyRegion.getByTestId("brand-family-tree")).toHaveTextContent("tree:brand-1:none");
    expect(familyRegion.queryByRole("heading", { name: "Popular items" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Popular items" })).toBeInTheDocument();
    expect(within(overview).queryByRole("heading", { name: "Latest items" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /MacBook Pro/ })).toHaveAttribute("href", "/item-detail/item-popular");

    // Switch to List view
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /MacBook Pro/ })).toBeInTheDocument();

    // Switch Sort to Newest First (Latest items)
    fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "latest" } });
    expect(within(overview).getByRole("heading", { name: "Latest items" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /MacBook Air/ })).toHaveAttribute("href", "/item-detail/item-latest");
  });

  it("renders the family tree and empty items message when the active family has no items", () => {
    render(
      <BrandInfoPanel
        entityId="brand-1"
        families={[{ pkey: "fam-1", name: "MacBook" }]}
        popularItems={[]}
        latestItems={[]}
        selectedFamilyId="fam-1"
        selectedYear={null}
        familyItems={[]}
      />,
    );

    expect(screen.getByTestId("brand-family-tree")).toHaveTextContent("tree:brand-1:fam-1");
    expect(screen.getByRole("heading", { name: /Items in MacBook/ })).toBeInTheDocument();
    expect(
      screen.getByText("No items are available for the selected family yet."),
    ).toBeInTheDocument();
  });

  it("groups family items by year inside Collapse panels including Unknown year", () => {
    render(
      <BrandInfoPanel
        entityId="brand-1"
        families={[
          { pkey: "fam-1", name: "MacBook" },
          { pkey: "fam-2", name: "iPhone", description: "Flagship smartphone lineup." },
        ]}
        popularItems={[]}
        latestItems={[]}
        selectedFamilyId="fam-2"
        selectedYear="2025"
        familyItems={[
          {
            pkey: "item-2025",
            name: "iPhone 17",
            year: 2025,
            media: ["https://cdn.example/iphone17.jpg"],
          },
          {
            pkey: "item-unknown",
            name: "iPhone Classic",
          },
        ]}
      />,
    );

    const familyRegion = within(screen.getByRole("region", { name: "Product families" }));
    expect(familyRegion.getByTestId("brand-family-tree")).toHaveTextContent("tree:brand-1:fam-2");
    expect(familyRegion.queryByTestId("antd-collapse")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /Items in iPhone/ })).toBeInTheDocument();
    expect(screen.getByText("Flagship smartphone lineup.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Popular items" })).not.toBeInTheDocument();
    expect(screen.getByTestId("antd-collapse")).toHaveAttribute("data-active-key", "2025");
    expect(screen.getByRole("heading", { name: /Year 2025/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Unknown year/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /iPhone 17/ })).toHaveAttribute(
      "href",
      "/item-detail/item-2025",
    );
    expect(screen.getByRole("link", { name: /iPhone Classic/ })).toHaveAttribute(
      "href",
      "/item-detail/item-unknown",
    );
  });
});

describe("BrandItemCardGrid", () => {
  it("renders the emptyMessage when items array is empty", () => {
    render(<BrandItemCardGrid items={[]} emptyMessage="Nothing here yet." />);

    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
  });

  it("renders default and compact card variants with images, placeholders, and year labels", () => {
    const sampleItems = [
      {
        pkey: "item 1",
        name: "Studio Display",
        media: [" https://cdn.example/display.jpg "],
        year: 2025,
      },
      {
        year: "2023",
      },
      {
        pkey: "item-3",
        name: "Magic Trackpad",
      },
    ];

    const { rerender } = render(
      <BrandItemCardGrid items={sampleItems} emptyMessage="Empty" />,
      { wrapper: ({ children }) => <LocaleProvider initialLocale="es">{children}</LocaleProvider> },
    );

    expect(screen.getByRole("link", { name: /Studio Display/ })).toHaveAttribute(
      "href",
      "/item-detail/item%201",
    );
    expect(screen.getByAltText("Studio Display")).toHaveAttribute(
      "src",
      "https://cdn.example/display.jpg",
    );
    expect(screen.getByText("Year 2025")).toBeInTheDocument();
    expect(screen.getByText("Item 2")).toBeInTheDocument();
    expect(screen.getByText("Year 2023")).toBeInTheDocument();
    expect(screen.getAllByText("Sin imagen")).toHaveLength(2);
    expect(screen.getByText("Magic Trackpad")).toBeInTheDocument();

    rerender(<BrandItemCardGrid items={sampleItems} emptyMessage="Empty" compact />);
    expect(screen.getByAltText("Studio Display")).toHaveClass("object-contain");

    fireEvent.error(screen.getByAltText("Studio Display"));
    expect(screen.getAllByText("Sin imagen")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /Studio Display/ })).toHaveAttribute(
      "href",
      "/item-detail/item%201",
    );
  });
});
