import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
  SiteDetailTabs: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="site-detail-tabs">{children}</div>
  ),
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

vi.mock("@/components/page/shared/entity-programs-section", () => ({
  EntityProgramsSection: () => null,
}));

vi.mock("@/components/page/shared/entity-recent-articles-card", () => ({
  EntityRecentArticlesCard: () => <div>entity-recent-articles-card</div>,
}));

import { SiteDetailPage } from "./site-detail-page";

const siteProps = {
  entityId: "site-1",
  stats: null,
  recentNews: [],
  currentNewsPage: 1,
  newsList: null,
  experiences: null,
  countData: null,
  ratingRecords: [],
  scoreGroup: null,
  analyticsExperiences: null,
  trendData: null,
  keywordNews: null,
  categories: [],
  selectedCategory: null,
  selectedCategoryItems: [],
};

describe("SiteDetailPage", () => {
  it("renders the analytics shell and external site link in interactive mode", () => {
    render(
      <SiteDetailPage
        {...siteProps}
        entity={{
          title: "Amazon",
          url: "https://www.amazon.com",
          wiki_query_title: "Amazon (company)",
          published: true,
        }}
        currentView="analytics"
      />,
    );

    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    const body = within(screen.getByTestId("site-detail-tabs"));
    expect(body.getByText("site-analytics-section")).toBeInTheDocument();
    expect(screen.getByText("entity-recent-articles-card")).toBeInTheDocument();
    expect(screen.getByText("entity-google-trend-card")).toBeInTheDocument();
    expect(screen.queryByText("site-category-section")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Amazon" })).toBeInTheDocument();
    expect(screen.getByText("amazon.com")).toBeInTheDocument();
    const visitLink = screen.getByRole("link", { name: "Visit website" });
    expect(visitLink).toHaveAttribute("href", "https://www.amazon.com");
    expect(visitLink).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Wikipedia" })).toHaveAttribute(
      "href",
      "https://en.wikipedia.org/wiki/Amazon%20(company)",
    );
  });

  it("keeps external articles and trends out of Related News", () => {
    render(
      <SiteDetailPage
        {...siteProps}
        entity={{ title: "Amazon", published: true }}
        currentView="news"
      />,
    );

    expect(screen.getByText("site-news-panel")).toBeInTheDocument();
    expect(screen.queryByText("entity-recent-articles-card")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-google-trend-card")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Visit website" })).not.toBeInTheDocument();
  });

  it("hides interactive controls in preview mode and renders the selected category view", () => {
    render(
      <SiteDetailPage
        {...siteProps}
        entity={{
          title: "Amazon",
          published: false,
        }}
        currentView="categories"
        isPreview
      />,
    );

    expect(screen.getByText("This site is unpublished")).toBeInTheDocument();
    expect(screen.getByText("site-category-section")).toBeInTheDocument();
    expect(screen.queryByTestId("site-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
  });
});
