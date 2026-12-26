"use client";

import { useCallback } from "react";

import {
  AnalyticsPanelSkeleton,
  usePanelData,
} from "@/components/page/shared/detail-panel-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import type { EntityRecord, SiteNewsListBundle } from "@/lib/stingy-mouse-api";

import { SiteAnalyticsSection } from "./site-analytics-section";
import { SiteCategorySection } from "./site-category-section";
import {
  getSiteAnalyticsData,
  getSiteDealsData,
  getSiteOverviewData,
  type SiteAnalyticsData,
  type SiteOverviewData,
} from "./site-detail-data";
import { SiteNewsPanel } from "./site-news-panel";

const emptyOverview: SiteOverviewData = {
  categories: [],
  popularNews: [],
  recentNews: [],
};

type SiteGeneralPanelProps = {
  entityId: string;
  selectedCategory: EntityRecord | null;
  selectedCategoryItems: EntityRecord[];
  initialOverview: SiteOverviewData | null;
};

export function SiteGeneralPanel({
  entityId,
  selectedCategory,
  selectedCategoryItems,
  initialOverview,
}: SiteGeneralPanelProps) {
  const load = useCallback(() => getSiteOverviewData(entityId), [entityId]);
  const overview = usePanelData(initialOverview, load);
  const { categories, popularNews, recentNews } =
    overview.status === "loaded" ? overview.data : emptyOverview;

  return (
    <SiteCategorySection
      entityId={entityId}
      categories={categories}
      selectedCategory={selectedCategory}
      selectedItems={selectedCategoryItems}
      popularNews={popularNews}
      recentNews={recentNews}
      overviewStatus={overview.status === "loaded" ? undefined : overview.status}
    />
  );
}

type SiteDetailAnalyticsPanelProps = {
  entityId: string;
  title: string;
  initialAnalytics: SiteAnalyticsData | null;
};

export function SiteDetailAnalyticsPanel({
  entityId,
  title,
  initialAnalytics,
}: SiteDetailAnalyticsPanelProps) {
  const load = useCallback(() => getSiteAnalyticsData(entityId), [entityId]);
  const analytics = usePanelData(initialAnalytics, load);

  if (analytics.status === "error") {
    return <EmptyStateCard>Store analytics could not be loaded.</EmptyStateCard>;
  }
  if (analytics.status === "loading") {
    return <AnalyticsPanelSkeleton />;
  }

  return (
    <SiteAnalyticsSection
      title={title}
      stats={analytics.data.stats}
      countData={analytics.data.countData}
      ratingRecords={analytics.data.ratingRecords}
      scoreGroup={analytics.data.scoreGroup}
      analyticsExperiences={analytics.data.analyticsExperiences}
    />
  );
}

type SiteRelatedNewsPanelProps = {
  entityId: string;
  currentNewsPage: number;
  initialNewsList: SiteNewsListBundle | null;
};

export function SiteRelatedNewsPanel({
  entityId,
  currentNewsPage,
  initialNewsList,
}: SiteRelatedNewsPanelProps) {
  const load = useCallback(
    () => getSiteDealsData(entityId, currentNewsPage),
    [entityId, currentNewsPage],
  );
  const news = usePanelData(initialNewsList, load);

  if (news.status === "error") {
    return <EmptyStateCard>Related store deals could not be loaded.</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return (
      <p role="status" className="text-sm text-[var(--sm-text-muted)]">
        Loading store deals…
      </p>
    );
  }

  return (
    <SiteNewsPanel
      entityId={entityId}
      newsList={news.data}
      currentNewsPage={currentNewsPage}
    />
  );
}
