import { StrictMode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getNewsAnalyticsBundle, type NewsAnalyticsBundle } from "@/lib/stingy-mouse-api";

import { NewsDetailAnalyticsPanel } from "./news-detail-analytics-panel";
import { NewsDetailTabs } from "./news-detail-tabs";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

vi.mock("@/lib/stingy-mouse-api", () => ({
  getNewsAnalyticsBundle: vi.fn(),
}));

vi.mock("./news-analytics-section", () => ({
  NewsAnalyticsSection: ({ analytics }: { analytics: NewsAnalyticsBundle }) => (
    <h2>Recorded prices ({analytics.pricingRecords.length})</h2>
  ),
}));

const entity = { pkey: "deal one" };
const descriptionPath = "/news-detail/deal%20one";
const analyticsPath = `${descriptionPath}/analytics`;
const analytics = { itemStats: null, siteStats: null, pricingRecords: [{ price: 99 }] };
const fetchAnalytics = vi.mocked(getNewsAnalyticsBundle);

function tabs(initialAnalytics: NewsAnalyticsBundle | null = null) {
  return (
    <StrictMode>
      <NewsDetailTabs
        activeTab="description"
        analyticsPanel={<NewsDetailAnalyticsPanel entity={entity} initialAnalytics={initialAnalytics} />}
        entityId={entity.pkey}
        headerAction={<a href="https://example.com/deal">See the deal</a>}
        isPreview={false}
      >
        <p>Deal description</p>
      </NewsDetailTabs>
    </StrictMode>
  );
}

describe("News detail tabs", () => {
  beforeEach(() => {
    fetchAnalytics.mockReset();
    window.history.replaceState(null, "", `${descriptionPath}?campaign=feed`);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("loads analytics on first visit and reuses it when switching tabs", async () => {
    fetchAnalytics.mockResolvedValue(analytics);
    const { rerender } = render(tabs());
    const dealLink = screen.getByRole("link", { name: "See the deal" });
    expect(screen.getByRole("tablist").parentElement).toContainElement(dealLink);

    expect(screen.getByText("Deal description")).toBeVisible();
    expect(fetchAnalytics).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("tab", { name: "Analytics" }));
    expect(window.location.pathname + window.location.search).toBe(`${analyticsPath}?campaign=feed`);
    rerender(tabs());

    const analyticsPanel = within(screen.getByRole("tabpanel", { name: "Analytics" }));
    expect(analyticsPanel.getByRole("status", { name: "Analytics" })).toHaveAttribute("aria-busy", "true");
    expect(await analyticsPanel.findByRole("heading", { name: "Recorded prices (1)" })).toBeInTheDocument();
    expect(dealLink).toBeVisible();

    fireEvent.click(screen.getByRole("tab", { name: "Description" }));
    expect(window.location.pathname + window.location.search).toBe(`${descriptionPath}?campaign=feed`);
    rerender(tabs());
    expect(screen.getByRole("tabpanel", { name: "Description" })).toHaveTextContent("Deal description");

    fireEvent.click(screen.getByRole("tab", { name: "Analytics" }));
    rerender(tabs());

    expect(screen.getByRole("tabpanel", { name: "Analytics" })).toHaveTextContent("Recorded prices (1)");
    expect(fetchAnalytics).toHaveBeenCalledExactlyOnceWith(entity);
  });

  it("shows server-provided analytics on a direct visit without fetching again", () => {
    window.history.replaceState(null, "", `${analyticsPath}/`);
    render(tabs(analytics));

    expect(screen.getByRole("tab", { name: "Analytics", selected: true })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recorded prices (1)" })).toBeVisible();
    expect(fetchAnalytics).not.toHaveBeenCalled();
  });

  it("replaces loading with empty analytics when the request fails", async () => {
    const failure = new Error("Price history unavailable");
    fetchAnalytics.mockRejectedValue(failure);
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    window.history.replaceState(null, "", analyticsPath);
    render(tabs());

    expect(await screen.findByRole("heading", { name: "Recorded prices (0)" })).toBeVisible();
    expect(screen.queryByRole("status", { name: "Analytics" })).not.toBeInTheDocument();
    expect(logError).toHaveBeenCalledWith(failure);
  });
});
