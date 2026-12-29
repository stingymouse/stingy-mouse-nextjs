import { StrictMode } from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getBrandRecentNews } from "@/lib/stingy-mouse-api";

import {
  getBrandAnalyticsData,
  getBrandCatalogData,
  getBrandOverviewData,
  type BrandAnalyticsData,
  type BrandOverviewData,
} from "./brand-detail-data";
import {
  BrandCatalogTabPanel,
  BrandDetailAnalyticsPanel,
  BrandGeneralPanel,
  BrandRelatedNewsPanel,
} from "./brand-detail-data-panels";

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stingy-mouse-api")>()),
  getBrandRecentNews: vi.fn(),
}));
vi.mock("./brand-detail-data", () => ({
  getBrandAnalyticsData: vi.fn(),
  getBrandOverviewData: vi.fn(),
  getBrandCatalogData: vi.fn(),
}));
vi.mock("./brand-family-tree", () => ({
  BrandFamilyTree: () => <div>Family tree</div>,
}));
vi.mock("./brand-family-panel", () => ({
  BrandFamilyPanel: ({ familyName }: { familyName: string }) => (
    <div>Items in {familyName}</div>
  ),
}));
vi.mock("./brand-analytics-section", () => ({
  BrandAnalyticsSection: ({ latestRatedItems }: { latestRatedItems: unknown[] }) => (
    <div>{latestRatedItems.length} rated items</div>
  ),
}));

const entityId = "brand-1";
const catalogFamilyProps = {
  entityId,
  families: [{ pkey: "family-1", name: "Small appliances" }],
  selectedYear: null,
  familyItems: [],
};
const analytics: BrandAnalyticsData = {
  countData: null,
  stats: null,
  latestRatedItems: [{ pkey: "item-1" }],
  scoreGroup: null,
};

describe("Brand Detail data panels", () => {
  beforeEach(() => {
    vi.mocked(getBrandAnalyticsData).mockReset();
    vi.mocked(getBrandCatalogData).mockReset();
    vi.mocked(getBrandOverviewData).mockReset();
    vi.mocked(getBrandRecentNews).mockReset();
  });

  it("loads lazy overview data on General without rendering the family tree", async () => {
    const pending = Promise.withResolvers<BrandOverviewData>();
    vi.mocked(getBrandOverviewData).mockReturnValueOnce(pending.promise);

    render(<BrandGeneralPanel entityId={entityId} initialOverview={null} />);

    expect(screen.queryByText("Family tree")).not.toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Popular and latest items" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(vi.mocked(getBrandOverviewData)).toHaveBeenCalledExactlyOnceWith(entityId);

    await act(async () => {
      pending.resolve({ popularItems: [], latestItems: [] });
    });

    expect(screen.getByRole("heading", { name: "Popular items" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Latest items" })).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("renders the family tree in Catalog and skips full catalog requests when a family is selected", () => {
    render(
      <BrandCatalogTabPanel
        {...catalogFamilyProps}
        selectedFamilyId="family-1"
        initialCatalog={null}
      />,
    );

    expect(screen.getByText("Family tree")).toBeVisible();
    expect(screen.getByText("Items in Small appliances")).toBeVisible();
    expect(getBrandCatalogData).not.toHaveBeenCalled();
  });

  it("uses server-seeded analytics without a duplicate request", () => {
    render(
      <BrandDetailAnalyticsPanel
        entityId={entityId}
        title="Sample brand"
        initialAnalytics={analytics}
      />,
    );

    expect(screen.getByText("1 rated items")).toBeVisible();
    expect(getBrandAnalyticsData).not.toHaveBeenCalled();
  });

  it("shares the lazy Analytics request in Strict Mode", async () => {
    const pending = Promise.withResolvers<BrandAnalyticsData>();
    vi.mocked(getBrandAnalyticsData).mockReturnValueOnce(pending.promise);

    render(
      <StrictMode>
        <BrandDetailAnalyticsPanel
          entityId={entityId}
          title="Sample brand"
          initialAnalytics={null}
        />
      </StrictMode>,
    );
    expect(screen.getByRole("status", { name: "Analytics" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(vi.mocked(getBrandAnalyticsData)).toHaveBeenCalledExactlyOnceWith(entityId);

    await act(async () => {
      pending.resolve(analytics);
    });
    expect(await screen.findByText("1 rated items")).toBeVisible();
  });

  it("uses an empty server-seeded news list without loading it again", () => {
    render(<BrandRelatedNewsPanel entityId={entityId} initialNews={[]} />);

    expect(
      screen.getByText("No recent news is available for this brand."),
    ).toBeVisible();
    expect(getBrandRecentNews).not.toHaveBeenCalled();
  });

  it("shows a local error for a failed news request without retrying on rerender", async () => {
    vi.mocked(getBrandRecentNews).mockRejectedValueOnce(new Error("offline"));
    const { rerender } = render(
      <BrandRelatedNewsPanel entityId={entityId} initialNews={null} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading related news");
    expect(
      await screen.findByText("Related news could not be loaded."),
    ).toBeVisible();

    rerender(<BrandRelatedNewsPanel entityId={entityId} initialNews={null} />);
    expect(vi.mocked(getBrandRecentNews)).toHaveBeenCalledExactlyOnceWith(entityId);
  });
});
