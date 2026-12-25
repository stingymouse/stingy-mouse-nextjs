import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./site-detail-data", () => ({
  getSiteOverviewData: vi.fn(),
  getSiteAnalyticsData: vi.fn(),
  getSiteDealsData: vi.fn(),
}));

vi.mock("./site-category-section", () => ({
  SiteCategorySection: ({
    categories,
    popularNews,
    overviewStatus,
  }: {
    categories: unknown[];
    popularNews?: unknown[];
    overviewStatus?: string;
  }) => (
    <div>
      {overviewStatus ?? `cats:${categories.length}:pop:${popularNews?.length ?? 0}`}
    </div>
  ),
}));

vi.mock("./site-analytics-section", () => ({
  SiteAnalyticsSection: ({ title }: { title: string }) => <div>analytics:{title}</div>,
}));

vi.mock("./site-news-panel", () => ({
  SiteNewsPanel: ({ newsList }: { newsList: { items: unknown[] } | null }) => (
    <div>deals:{newsList?.items.length ?? 0}</div>
  ),
}));

import {
  getSiteAnalyticsData,
  getSiteDealsData,
  getSiteOverviewData,
} from "./site-detail-data";
import {
  SiteDetailAnalyticsPanel,
  SiteGeneralPanel,
  SiteRelatedNewsPanel,
} from "./site-detail-data-panels";

describe("site detail lazy panels", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads overview data on demand when not preloaded", async () => {
    vi.mocked(getSiteOverviewData).mockResolvedValue({
      categories: [{ pkey: "c1" }],
      popularNews: [{ pkey: "p1" }, { pkey: "p2" }],
      recentNews: [],
    });

    render(
      <SiteGeneralPanel
        entityId="site-1"
        selectedCategory={null}
        selectedCategoryItems={[]}
        initialOverview={null}
      />,
    );

    expect(screen.getByText("loading")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("cats:1:pop:2")).toBeInTheDocument();
    });
  });

  it("loads analytics data on demand and handles errors", async () => {
    vi.mocked(getSiteAnalyticsData).mockResolvedValue({
      stats: null,
      countData: null,
      ratingRecords: [],
      scoreGroup: null,
      analyticsExperiences: null,
    });

    render(
      <SiteDetailAnalyticsPanel
        entityId="site-1"
        title="Costco"
        initialAnalytics={null}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("analytics:Costco")).toBeInTheDocument();
    });

    vi.mocked(getSiteAnalyticsData).mockRejectedValueOnce(new Error("network"));
    render(
      <SiteDetailAnalyticsPanel
        entityId="site-2"
        title="Target"
        initialAnalytics={null}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Store analytics could not be loaded.")).toBeInTheDocument();
    });
  });

  it("loads related deals on demand", async () => {
    vi.mocked(getSiteDealsData).mockResolvedValue({
      items: [{ pkey: "n1" }],
      totalCount: 1,
      sort: "created_at",
      includeCrawled: false,
    });

    render(
      <SiteRelatedNewsPanel
        entityId="site-1"
        currentNewsPage={1}
        initialNewsList={null}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading store deals");
    await waitFor(() => {
      expect(screen.getByText("deals:1")).toBeInTheDocument();
    });
  });
});
