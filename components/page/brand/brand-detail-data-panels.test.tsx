import { StrictMode } from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getBrandRecentNews } from "@/lib/stingy-mouse-api";

import {
  getBrandAnalyticsData,
  getBrandOverviewData,
  type BrandAnalyticsData,
  type BrandOverviewData,
} from "./brand-detail-data";
import { BrandDetailAnalyticsPanel, BrandGeneralPanel, BrandRelatedNewsPanel } from "./brand-detail-data-panels";

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/stingy-mouse-api")>(),
  getBrandRecentNews: vi.fn(),
}));
vi.mock("./brand-detail-data", () => ({
  getBrandAnalyticsData: vi.fn(),
  getBrandOverviewData: vi.fn(),
}));
vi.mock("./brand-family-tree", () => ({
  BrandFamilyTree: () => <div>Family tree</div>,
}));
vi.mock("./brand-family-panel", () => ({
  BrandFamilyPanel: ({ familyName }: { familyName: string }) => <div>Items in {familyName}</div>,
}));
vi.mock("./brand-analytics-section", () => ({
  BrandAnalyticsSection: ({ latestRatedItems }: { latestRatedItems: unknown[] }) => (
    <div>{latestRatedItems.length} rated items</div>
  ),
}));
vi.mock("@/components/page/shared/entity-google-trend-card", () => ({
  EntityGoogleTrendCard: () => <div>Trend chart</div>,
}));
vi.mock("@/components/page/shared/entity-recent-articles-card", () => ({
  EntityRecentArticlesCard: ({ articles }: { articles: unknown[] }) => <div>{articles.length} external articles</div>,
}));

const entityId = "brand-1";
const entity = { pkey: entityId, name: "Sample brand" };
const generalProps = {
  entityId,
  families: [{ pkey: "family-1", name: "Small appliances" }],
  selectedYear: null,
  familyItems: [],
};
const analytics: BrandAnalyticsData = {
  countData: null,
  stats: null,
  latestRatedItems: [{ pkey: "item-1" }],
  trendData: null,
  keywordNews: { articles: Array.from({ length: 12 }, (_, index) => ({ title: `Article ${index + 1}` })) },
};

describe("Brand Detail data panels", () => {
  beforeEach(() => {
    vi.mocked(getBrandAnalyticsData).mockReset();
    vi.mocked(getBrandOverviewData).mockReset();
    vi.mocked(getBrandRecentNews).mockReset();
  });

  it("keeps the family tree visible while lazy overview data loads", async () => {
    const pending = Promise.withResolvers<BrandOverviewData>();
    vi.mocked(getBrandOverviewData).mockReturnValueOnce(pending.promise);

    render(<BrandGeneralPanel {...generalProps} selectedFamilyId={null} initialOverview={null} />);

    expect(screen.getByText("Family tree")).toBeVisible();
    expect(screen.getByRole("status", { name: "Popular and latest items" })).toHaveAttribute("aria-busy", "true");
    expect(vi.mocked(getBrandOverviewData)).toHaveBeenCalledExactlyOnceWith(entityId);

    await act(async () => { pending.resolve({ popularItems: [], latestItems: [] }); });

    expect(screen.getByRole("heading", { name: "Popular items" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Latest items" })).toBeVisible();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("skips overview requests when a product family is already selected", () => {
    render(<BrandGeneralPanel {...generalProps} selectedFamilyId="family-1" initialOverview={null} />);

    expect(screen.getByText("Items in Small appliances")).toBeVisible();
    expect(getBrandOverviewData).not.toHaveBeenCalled();
  });

  it("uses server-seeded analytics without a duplicate request", () => {
    render(<BrandDetailAnalyticsPanel entityId={entityId} entity={entity} title={entity.name} initialAnalytics={analytics} />);

    expect(screen.getByText("1 rated items")).toBeVisible();
    expect(screen.getByText("8 external articles")).toBeVisible();
    expect(screen.getByText("Trend chart")).toBeVisible();
    expect(getBrandAnalyticsData).not.toHaveBeenCalled();
  });

  it("shares the lazy Analytics request in Strict Mode and ignores a stale result after entity recovery", async () => {
    const oldRequest = Promise.withResolvers<BrandAnalyticsData>();
    vi.mocked(getBrandAnalyticsData).mockReturnValueOnce(oldRequest.promise).mockResolvedValueOnce(analytics);

    const { rerender } = render(
      <StrictMode>
        <BrandDetailAnalyticsPanel entityId={entityId} entity={null} title={entity.name} initialAnalytics={null} />
      </StrictMode>,
    );
    expect(screen.getByRole("status", { name: "Analytics" })).toHaveAttribute("aria-busy", "true");
    expect(vi.mocked(getBrandAnalyticsData)).toHaveBeenCalledExactlyOnceWith(entityId, null);

    rerender(
      <StrictMode>
        <BrandDetailAnalyticsPanel entityId={entityId} entity={entity} title={entity.name} initialAnalytics={null} />
      </StrictMode>,
    );
    expect(await screen.findByText("1 rated items")).toBeVisible();
    expect(vi.mocked(getBrandAnalyticsData)).toHaveBeenCalledTimes(2);

    await act(async () => { oldRequest.resolve({ ...analytics, latestRatedItems: [] }); });
    expect(screen.getByText("1 rated items")).toBeVisible();
  });

  it("uses an empty server-seeded news list without loading it again", () => {
    render(<BrandRelatedNewsPanel entityId={entityId} initialNews={[]} />);

    expect(screen.getByText("No recent news is available for this brand.")).toBeVisible();
    expect(getBrandRecentNews).not.toHaveBeenCalled();
  });

  it("shows a local error for a failed news request without retrying on rerender", async () => {
    vi.mocked(getBrandRecentNews).mockRejectedValueOnce(new Error("offline"));
    const { rerender } = render(<BrandRelatedNewsPanel entityId={entityId} initialNews={null} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading related news");
    expect(await screen.findByText("Related news could not be loaded.")).toBeVisible();

    rerender(<BrandRelatedNewsPanel entityId={entityId} initialNews={null} />);
    expect(vi.mocked(getBrandRecentNews)).toHaveBeenCalledExactlyOnceWith(entityId);
  });
});
