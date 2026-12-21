import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock, capturedCharts } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  capturedCharts: [] as Array<{
    option: unknown;
    onPointClick?: (params: unknown) => void;
  }>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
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

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    profileError: false,
    loading: false,
    configured: true,
  }),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    onPointClick,
  }: {
    option: unknown;
    onPointClick?: (params: unknown) => void;
  }) => {
    capturedCharts.push({ option, onPointClick });
    return <div data-testid="mock-pie-chart" />;
  },
}));

vi.mock("@/components/page/home/home-macro-dashboard", () => ({
  HomeMacroDashboard: () => <div data-testid="mock-macro" />,
}));

import type { HomeDashboardData } from "@/lib/stingy-mouse-api";
import { HomeAnalyticsSection } from "./home-analytics-section";

function buildDashboardData(): HomeDashboardData {
  return {
    news: [],
    items: [],
    brands: [
      { pkey: "brand-apple", name: "Apple", count: 80 },
      { pkey: "brand-sony", name: "Sony", count: 35 },
    ],
    sites: [
      { pkey: "site-amazon", name: "Amazon", count: 110 },
      { pkey: "site-bestbuy", name: "Best Buy", count: 45 },
    ],
    events: [],
    newsUpdatedCount: [],
    itemUpdatedCount: [],
    ratingUpdatedCount: [],
    inflationSeries: [],
  };
}

describe("HomeAnalyticsSection pie sector click navigation", () => {
  beforeEach(() => {
    pushMock.mockReset();
    capturedCharts.length = 0;
  });

  it("navigates to brand detail and site detail when clicking a modern-charts pie slice", () => {
    render(<HomeAnalyticsSection data={buildDashboardData()} />);

    const brandChart = capturedCharts[capturedCharts.length - 1];
    const brandOption = brandChart?.option as {
      data: Array<{ id: string; label: string; value: number; entity: Record<string, unknown> }>;
    };
    const appleDatum = brandOption.data[0];

    brandChart?.onPointClick?.({
      type: "click",
      target: "pieSlice",
      category: "item",
      data: {
        id: appleDatum.id,
        label: appleDatum.label,
        value: appleDatum.value,
        datum: appleDatum,
      },
    });

    expect(pushMock).toHaveBeenCalledWith("/brand-detail/brand-apple");

    fireEvent.click(screen.getByRole("button", { name: "Sites" }));

    const siteChart = capturedCharts[capturedCharts.length - 1];
    const siteOption = siteChart?.option as {
      data: Array<{ id: string; label: string; value: number; entity: Record<string, unknown> }>;
    };
    const amazonDatum = siteOption.data[0];

    siteChart?.onPointClick?.({
      type: "click",
      target: "pieSlice",
      category: "item",
      data: {
        id: amazonDatum.id,
        label: amazonDatum.label,
        value: amazonDatum.value,
        datum: amazonDatum,
      },
    });

    expect(pushMock).toHaveBeenCalledWith("/site-detail/site-amazon");

    // Canvas or non-entity clicks should not trigger navigation.
    siteChart?.onPointClick?.({ type: "click", target: "canvas", category: "canvas" });
    expect(pushMock).toHaveBeenCalledTimes(2);
  });
});
