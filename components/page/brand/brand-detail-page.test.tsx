import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/page/brand/brand-analytics-section", () => ({
  BrandAnalyticsSection: () => <div>brand-analytics-section</div>,
}));

vi.mock("@/components/page/brand/brand-catalog-panel", () => ({
  BrandCatalogPanel: ({ selectedFamilyId }: { selectedFamilyId?: string | null }) => (
    <div>{selectedFamilyId ?? "brand-catalog-panel"}</div>
  ),
}));

vi.mock("@/components/page/brand/brand-info-panel", () => ({
  BrandInfoPanel: () => <div>brand-info-panel</div>,
}));

vi.mock("@/components/page/brand/brand-discussion-panel", () => ({
  BrandDiscussionPanel: ({ scrollToDiscussion }: { scrollToDiscussion: boolean }) => (
    <div data-scroll-to-discussion={scrollToDiscussion}>brand-discussion-panel</div>
  ),
}));

vi.mock("@/components/page/brand/brand-detail-tabs", () => ({
  BrandDetailTabs: ({
    activeTab,
    catalogHref,
    children,
    catalogPanel,
    analyticsPanel,
    newsPanel,
  }: {
    activeTab: "general" | "catalog" | "analytics" | "news";
    catalogHref?: string;
    children: React.ReactNode;
    catalogPanel: React.ReactNode;
    analyticsPanel: React.ReactNode;
    newsPanel: React.ReactNode;
  }) => {
    const panels = {
      general: children,
      catalog: catalogPanel,
      analytics: analyticsPanel,
      news: newsPanel,
    };
    return (
      <div data-testid="brand-detail-tabs" data-catalog-href={catalogHref}>
        {panels[activeTab]}
      </div>
    );
  },
}));

vi.mock("@/components/page/brand/brand-news-panel", () => ({
  BrandNewsPanel: () => <div>brand-news-panel</div>,
}));

vi.mock("@/components/page/shared/detail-hero-stats", () => ({
  DetailHeroStats: () => <div>detail-hero-stats</div>,
}));

vi.mock("@/components/page/shared/entity-social-actions", () => ({
  EntitySocialActions: () => <div>entity-social-actions</div>,
}));

vi.mock("@/components/page/shared/entity-google-trend-card", () => ({
  EntityGoogleTrendCard: () => <div>entity-google-trend-card</div>,
}));

vi.mock("@/components/page/shared/entity-image-carousel", () => ({
  EntityImageCarousel: () => <div>entity-image-carousel</div>,
}));

vi.mock("@/components/page/shared/item-family-management-panel", () => ({
  ItemFamilyManagementPanel: () => <div>item-family-management-panel</div>,
}));

vi.mock("@/components/page/shared/entity-management-panel", () => ({
  EntityManagementPanel: () => <div>entity-management-panel</div>,
}));

vi.mock("@/components/page/shared/entity-recent-articles-card", () => ({
  EntityRecentArticlesCard: () => <div>entity-recent-articles-card</div>,
}));

vi.mock("@/components/page/shared/entity-programs-section", () => ({
  EntityProgramsSection: () => null,
}));

vi.mock("@/components/page/shared/entity-share-button", () => ({
  EntityShareButton: () => <button type="button">Share</button>,
}));

import { BrandDetailPage } from "./brand-detail-page";

const brandProps = {
  entityId: "brand-1",
  families: [{ pkey: "family-1", name: "MacBook" }],
  popularItems: [],
  latestItems: [],
  selectedFamilyId: null,
  selectedYear: null,
  familyItems: [],
  experiences: null,
  countData: null,
  stats: null,
  latestRatedItems: [],
  trendData: null,
  keywordNews: null,
};

describe("BrandDetailPage", () => {
  it("renders the hero, always-visible Market Pulse (Google Trends + articles), analytics tab, and discussion card", () => {
    render(
      <BrandDetailPage
        {...brandProps}
        entity={{
          title: "Apple",
          url: "www.apple.com",
          wiki_query_title: "Apple_Inc.",
          published: true,
        }}
        currentView="analytics"
      />,
    );

    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    const panel = within(screen.getByTestId("brand-detail-tabs"));
    expect(panel.getByText("brand-analytics-section")).toBeInTheDocument();
    expect(panel.queryByText("brand-discussion-panel")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Discussion" })).getByText(
        "brand-discussion-panel",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("entity-google-trend-card")).toBeInTheDocument();
    expect(screen.getByText("entity-recent-articles-card")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Apple" })).toBeInTheDocument();
    expect(screen.getByText("apple.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Visit website" })).toHaveAttribute(
      "href",
      "https://www.apple.com",
    );
    expect(screen.getByRole("link", { name: "Wikipedia" })).toHaveAttribute(
      "href",
      "https://en.wikipedia.org/wiki/Apple_Inc.",
    );
    expect(screen.getByRole("link", { name: "Crunchbase" })).toHaveAttribute(
      "href",
      "https://www.crunchbase.com/organization/apple",
    );
  });

  it.each([
    ["info", "brand-info-panel"],
    ["catalog", "brand-catalog-panel"],
    ["news", "brand-news-panel"],
    ["discussion", "brand-info-panel"],
  ] as const)(
    "renders %s in the main card while retaining Google Trends and external articles",
    (currentView, marker) => {
      render(
        <BrandDetailPage
          {...brandProps}
          entity={{ title: "Apple", published: true }}
          currentView={currentView}
        />,
      );

      const tabs = screen.getByTestId("brand-detail-tabs");
      expect(within(tabs).getByText(marker)).toBeInTheDocument();
      const discussion = screen.getByRole("region", { name: "Discussion" });
      expect(within(discussion).getByText("brand-discussion-panel")).toHaveAttribute(
        "data-scroll-to-discussion",
        String(currentView === "discussion"),
      );
      expect(
        tabs.compareDocumentPosition(discussion) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(screen.getByText("entity-google-trend-card")).toBeInTheDocument();
      expect(screen.getByText("entity-recent-articles-card")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Visit website" })).not.toBeInTheDocument();
    },
  );

  it("keeps the selected family and year as the Catalog tab destination", () => {
    render(
      <BrandDetailPage
        {...brandProps}
        entity={{ title: "Apple", published: true }}
        selectedFamilyId="family-1"
        selectedYear="2025"
        currentView="family"
      />,
    );

    expect(screen.getByTestId("brand-detail-tabs")).toHaveAttribute(
      "data-catalog-href",
      "/brand-detail/brand-1/family/family-1/2025",
    );
    expect(screen.getByText("family-1")).toBeInTheDocument();
  });

  it("hides interactive controls in preview mode and renders the selected family view", () => {
    render(
      <BrandDetailPage
        {...brandProps}
        entity={{
          title: "Apple",
          published: false,
        }}
        selectedFamilyId="family-1"
        selectedYear="2025"
        currentView="family"
        isPreview
      />,
    );

    expect(screen.getByText("This brand is unpublished")).toBeInTheDocument();
    expect(screen.getByText("family-1")).toBeInTheDocument();
    expect(screen.queryByTestId("brand-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Discussion" })).not.toBeInTheDocument();
  });
});
