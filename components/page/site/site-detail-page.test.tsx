import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/page/site/site-detail-data-panels", () => ({
  SiteGeneralPanel: () => <div>site-general-panel</div>,
  SiteDetailAnalyticsPanel: () => <div>site-analytics-panel</div>,
  SiteRelatedNewsPanel: () => <div>site-news-panel</div>,
}));

vi.mock("@/components/page/site/site-discussion-panel", () => ({
  SiteDiscussionPanel: ({ scrollToDiscussion }: { scrollToDiscussion?: boolean }) => (
    <div data-scroll={String(Boolean(scrollToDiscussion))}>site-discussion-panel</div>
  ),
}));

vi.mock("@/components/page/site/site-detail-tabs", () => ({
  SiteDetailTabs: ({
    activeTab,
    children,
    analyticsPanel,
    newsPanel,
  }: {
    activeTab: "categories" | "analytics" | "news";
    children: React.ReactNode;
    analyticsPanel: React.ReactNode;
    newsPanel: React.ReactNode;
  }) => (
    <div data-testid="site-detail-tabs" data-active-tab={activeTab}>
      {activeTab === "analytics"
        ? analyticsPanel
        : activeTab === "news"
          ? newsPanel
          : children}
    </div>
  ),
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

vi.mock("@/components/page/shared/entity-share-button", () => ({
  EntityShareButton: () => <button type="button">Share</button>,
}));

import { SiteDetailPage } from "./site-detail-page";

const siteProps = {
  entityId: "site-1",
  stats: null,
  recentNews: [],
  popularNews: [],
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
  it("renders the hero, always-visible Market Pulse (Google Trends + articles), analytics tab, and discussion card", () => {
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
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    const body = within(screen.getByTestId("site-detail-tabs"));
    expect(body.getByText("site-analytics-panel")).toBeInTheDocument();
    expect(screen.getByText("entity-recent-articles-card")).toBeInTheDocument();
    expect(screen.getByText("entity-google-trend-card")).toBeInTheDocument();
    expect(screen.getByText("site-discussion-panel")).toBeInTheDocument();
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

  it("retains Google Trends and external articles on Related News and General views too", () => {
    render(
      <SiteDetailPage
        {...siteProps}
        entity={{ title: "Amazon", published: true }}
        currentView="news"
      />,
    );

    expect(screen.getByText("site-news-panel")).toBeInTheDocument();
    expect(screen.getByText("entity-recent-articles-card")).toBeInTheDocument();
    expect(screen.getByText("entity-google-trend-card")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Visit website" })).not.toBeInTheDocument();
  });

  it("scrolls to Discussion when opened on the discussion view", () => {
    render(
      <SiteDetailPage
        {...siteProps}
        entity={{ title: "Amazon", published: true }}
        currentView="discussion"
      />,
    );

    expect(screen.getByText("site-discussion-panel")).toHaveAttribute("data-scroll", "true");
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
    expect(screen.getByText("site-general-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("site-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
    expect(screen.queryByText("site-discussion-panel")).not.toBeInTheDocument();
  });
});
