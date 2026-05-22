import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("antd", () => ({
  Button: ({
    href,
    children,
  }: {
    href?: string;
    children?: React.ReactNode;
  }) => (href ? <a href={href}>{children}</a> : <button type="button">{children}</button>),
}));

vi.mock("@/components/page/brand/brand-analytics-section", () => ({
  BrandAnalyticsSection: () => <div>brand-analytics-section</div>,
}));

vi.mock("@/components/page/brand/brand-family-panel", () => ({
  BrandFamilyPanel: () => <div>brand-family-panel</div>,
}));

vi.mock("@/components/page/brand/brand-info-panel", () => ({
  BrandInfoPanel: () => <div>brand-info-panel</div>,
}));

vi.mock("@/components/page/brand/brand-discussion-panel", () => ({
  BrandDiscussionPanel: () => <div>brand-discussion-panel</div>,
}));

vi.mock("@/components/page/brand/brand-detail-tabs", () => ({
  BrandDetailTabs: () => <div>brand-detail-tabs</div>,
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

import { BrandDetailPage } from "./brand-detail-page";

describe("BrandDetailPage", () => {
  it("renders the analytics shell and external brand links in interactive mode", () => {
    render(
      <BrandDetailPage
        entityId="brand-1"
        entity={{
          title: "Apple",
          url: "apple.com",
          published: true,
        }}
        families={[{ pkey: "family-1", name: "MacBook" }]}
        popularItems={[]}
        latestItems={[]}
        selectedFamilyId={null}
        selectedYear={null}
        familyItems={[]}
        experiences={null}
        countData={null}
        stats={null}
        latestRatedItems={[]}
        trendData={null}
        keywordNews={null}
        currentView="analytics"
      />,
    );

    expect(screen.getByText("brand-detail-tabs")).toBeInTheDocument();
    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    expect(screen.getByText("brand-analytics-section")).toBeInTheDocument();
    expect(screen.queryByText("brand-family-panel")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Apple" })).toHaveAttribute("href", "https://apple.com");
  });

  it("hides interactive controls in preview mode and renders the selected family view", () => {
    render(
      <BrandDetailPage
        entityId="brand-1"
        entity={{
          title: "Apple",
          published: false,
        }}
        families={[{ pkey: "family-1", name: "MacBook" }]}
        popularItems={[]}
        latestItems={[]}
        selectedFamilyId="family-1"
        selectedYear="2025"
        familyItems={[]}
        experiences={null}
        countData={null}
        stats={null}
        latestRatedItems={[]}
        trendData={null}
        keywordNews={null}
        currentView="family"
        isPreview
      />,
    );

    expect(screen.getByText("This brand is unpublished")).toBeInTheDocument();
    expect(screen.getByText("brand-family-panel")).toBeInTheDocument();
    expect(screen.queryByText("brand-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
  });
});
