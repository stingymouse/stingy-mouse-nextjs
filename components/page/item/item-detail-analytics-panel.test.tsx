import { StrictMode } from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getItemAnalyticsBundle, type ItemAnalyticsBundle } from "@/lib/stingy-mouse-api";
import { ItemDetailAnalyticsPanel } from "./item-detail-analytics-panel";

vi.mock("@/lib/stingy-mouse-api", () => ({ getItemAnalyticsBundle: vi.fn() }));
vi.mock("./item-analytics-section", () => ({
  ItemAnalyticsSection: ({ analytics }: { analytics: ItemAnalyticsBundle }) => (
    <div>{analytics.pricingRecords.length} recorded prices</div>
  ),
}));

const entityId = "item-1";
const entity = { pkey: entityId, Brand: { pkey: "brand-1" } };
const analytics: ItemAnalyticsBundle = {
  itemStats: null,
  brandStats: { average: 4 },
  pricingRecords: [{ price: 99 }],
  recentBrandNews: [],
};
const fetchAnalytics = vi.mocked(getItemAnalyticsBundle);

describe("ItemDetailAnalyticsPanel", () => {
  beforeEach(() => { fetchAnalytics.mockReset(); });

  it("renders server-seeded analytics without another request", () => {
    render(<ItemDetailAnalyticsPanel entity={entity} entityId={entityId} initialAnalytics={analytics} />);

    expect(screen.getByText("1 recorded prices")).toBeVisible();
    expect(fetchAnalytics).not.toHaveBeenCalled();
  });

  it("shares the first request in Strict Mode and refreshes after authenticated item recovery", async () => {
    const pending = Promise.withResolvers<ItemAnalyticsBundle>();
    fetchAnalytics.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(analytics);

    const { rerender } = render(
      <StrictMode>
        <ItemDetailAnalyticsPanel entity={null} entityId={entityId} initialAnalytics={null} />
      </StrictMode>,
    );
    expect(screen.getByRole("status", { name: "Analytics" })).toHaveAttribute("aria-busy", "true");
    expect(fetchAnalytics).toHaveBeenCalledExactlyOnceWith(null, entityId);

    rerender(
      <StrictMode>
        <ItemDetailAnalyticsPanel entity={entity} entityId={entityId} initialAnalytics={null} />
      </StrictMode>,
    );
    expect(await screen.findByText("1 recorded prices")).toBeVisible();
    expect(fetchAnalytics).toHaveBeenCalledTimes(2);
    expect(fetchAnalytics).toHaveBeenLastCalledWith(entity, entityId);

    await act(async () => { pending.resolve({ ...analytics, pricingRecords: [] }); });
    expect(screen.getByText("1 recorded prices")).toBeVisible();
  });
});
