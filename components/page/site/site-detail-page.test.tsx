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

vi.mock("@/components/page/site/site-analytics-section", () => ({
  SiteAnalyticsSection: () => <div>site-analytics-section</div>,
}));

vi.mock("@/components/page/site/site-category-section", () => ({
  SiteCategorySection: () => <div>site-category-section</div>,
}));

vi.mock("@/components/page/site/site-discussion-panel", () => ({
  SiteDiscussionPanel: () => <div>site-discussion-panel</div>,
}));

vi.mock("@/components/page/site/site-detail-tabs", () => ({
  SiteDetailTabs: () => <div>site-detail-tabs</div>,
}));

vi.mock("@/components/page/site/site-news-panel", () => ({
  SiteNewsPanel: () => <div>site-news-panel</div>,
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

vi.mock("@/components/page/shared/entity-management-panel", () => ({
  EntityManagementPanel: () => <div>entity-management-panel</div>,
}));

vi.mock("@/components/page/shared/entity-recent-articles-card", () => ({
  EntityRecentArticlesCard: () => <div>entity-recent-articles-card</div>,
}));

import { SiteDetailPage } from "./site-detail-page";

describe("SiteDetailPage", () => {
  it("renders the analytics shell and external site link in interactive mode", () => {
    render(
      <SiteDetailPage
        entityId="site-1"
        entity={{
          title: "Amazon",
          url: "amazon.com",
          published: true,
        }}
        stats={null}
        recentNews={[]}
        currentView="analytics"
        currentNewsPage={1}
        newsList={null}
        experiences={null}
        countData={null}
        ratingRecords={[]}
        scoreGroup={null}
        analyticsExperiences={null}
        trendData={null}
        keywordNews={null}
        categories={[]}
        selectedCategory={null}
        selectedCategoryItems={[]}
      />,
    );

    expect(screen.getByText("site-detail-tabs")).toBeInTheDocument();
    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    expect(screen.getByText("site-analytics-section")).toBeInTheDocument();
    expect(screen.queryByText("site-category-section")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Amazon" })).toHaveAttribute("href", "https://amazon.com");
    expect(screen.queryByText("No sales tax")).not.toBeInTheDocument();
  });

  it("hides interactive controls in preview mode and renders the selected category view", () => {
    render(
      <SiteDetailPage
        entityId="site-1"
        entity={{
          title: "Amazon",
          published: false,
        }}
        stats={null}
        recentNews={[]}
        currentView="categories"
        currentNewsPage={1}
        newsList={null}
        experiences={null}
        countData={null}
        ratingRecords={[]}
        scoreGroup={null}
        analyticsExperiences={null}
        trendData={null}
        keywordNews={null}
        categories={[]}
        selectedCategory={null}
        selectedCategoryItems={[]}
        isPreview
      />,
    );

    expect(screen.getByText("This site is unpublished")).toBeInTheDocument();
    expect(screen.getByText("site-category-section")).toBeInTheDocument();
    expect(screen.queryByText("site-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
  });

  it("shows the no-sales-tax badge for flagged sites", () => {
    render(
      <SiteDetailPage
        entityId="site-1"
        entity={{
          title: "B&H Photo",
          published: true,
          no_sales_tax: true,
        }}
        stats={null}
        recentNews={[]}
        currentView="analytics"
        currentNewsPage={1}
        newsList={null}
        experiences={null}
        countData={null}
        ratingRecords={[]}
        scoreGroup={null}
        analyticsExperiences={null}
        trendData={null}
        keywordNews={null}
        categories={[]}
        selectedCategory={null}
        selectedCategoryItems={[]}
      />,
    );

    expect(screen.getByText("No sales tax")).toBeInTheDocument();
  });
});
