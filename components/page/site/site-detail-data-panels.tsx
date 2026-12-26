"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

type PanelState<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; data: T };

function usePanelData<T>(initialData: T | null, load: () => Promise<T>): PanelState<T> {
  const requestRef = useRef<{ load: () => Promise<T>; promise: Promise<T> } | null>(null);
  const [result, setResult] = useState<{
    load: () => Promise<T>;
    state: PanelState<T>;
  } | null>(null);

  useEffect(() => {
    if (initialData !== null) return;

    const previous = requestRef.current;
    const request = previous?.load === load ? previous : { load, promise: load() };
    requestRef.current = request;

    let cancelled = false;
    void request.promise.then(
      (data) => {
        if (!cancelled) setResult({ load, state: { status: "loaded", data } });
      },
      () => {
        if (!cancelled) setResult({ load, state: { status: "error" } });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [initialData, load]);

  if (initialData !== null) return { status: "loaded", data: initialData };
  return result?.load === load ? result.state : { status: "loading" };
}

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
    return (
      <div
        aria-busy="true"
        aria-label="Analytics"
        role="status"
        className="space-y-5 motion-safe:animate-pulse"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
            />
          ))}
        </div>
        <div
          aria-hidden="true"
          className="h-72 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
        />
      </div>
    );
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
