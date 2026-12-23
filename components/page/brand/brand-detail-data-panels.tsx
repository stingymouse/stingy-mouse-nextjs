"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { buildTrendOption, readKeywordArticles } from "@/components/page/shared/entity-detail-format";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import { getBrandRecentNews, type EntityRecord } from "@/lib/stingy-mouse-api";

import { BrandAnalyticsSection } from "./brand-analytics-section";
import {
  getBrandAnalyticsData,
  getBrandOverviewData,
  type BrandAnalyticsData,
  type BrandOverviewData,
} from "./brand-detail-data";
import { BrandInfoPanel } from "./brand-info-panel";
import { BrandNewsPanel } from "./brand-news-panel";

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
    void request.promise.then((data) => {
      if (!cancelled) setResult({ load, state: { status: "loaded", data } });
    }, () => {
      if (!cancelled) setResult({ load, state: { status: "error" } });
    });

    return () => { cancelled = true; };
  }, [initialData, load]);

  if (initialData !== null) return { status: "loaded", data: initialData };
  return result?.load === load ? result.state : { status: "loading" };
}

const emptyOverview: BrandOverviewData = { popularItems: [], latestItems: [] };

type BrandGeneralPanelProps = {
  entityId: string;
  families: EntityRecord[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
  initialOverview: BrandOverviewData | null;
};

export function BrandGeneralPanel({
  entityId,
  families,
  selectedFamilyId,
  selectedYear,
  familyItems,
  initialOverview,
}: BrandGeneralPanelProps) {
  const load = useCallback(() => getBrandOverviewData(entityId), [entityId]);
  const overview = usePanelData(selectedFamilyId ? emptyOverview : initialOverview, load);
  const { popularItems, latestItems } = overview.status === "loaded" ? overview.data : emptyOverview;

  return (
    <BrandInfoPanel
      entityId={entityId}
      families={families}
      selectedFamilyId={selectedFamilyId}
      selectedYear={selectedYear}
      familyItems={familyItems}
      popularItems={popularItems}
      latestItems={latestItems}
      overviewStatus={overview.status === "loaded" ? undefined : overview.status}
    />
  );
}

type BrandDetailAnalyticsPanelProps = {
  entityId: string;
  entity: EntityRecord | null;
  title: string;
  initialAnalytics: BrandAnalyticsData | null;
};

export function BrandDetailAnalyticsPanel({
  entityId,
  entity,
  title,
  initialAnalytics,
}: BrandDetailAnalyticsPanelProps) {
  const load = useCallback(() => getBrandAnalyticsData(entityId, entity), [entityId, entity]);
  const analytics = usePanelData(initialAnalytics, load);

  if (analytics.status === "error") {
    return <EmptyStateCard>Brand analytics could not be loaded.</EmptyStateCard>;
  }
  if (analytics.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Analytics" role="status" className="space-y-5 motion-safe:animate-pulse">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          ))}
        </div>
        <div aria-hidden="true" className="h-72 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
      </div>
    );
  }

  const { countData, stats, latestRatedItems, trendData, keywordNews } = analytics.data;
  return (
    <div className="space-y-6">
      <BrandAnalyticsSection title={title} stats={stats} countData={countData} latestRatedItems={latestRatedItems} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <EntityRecentArticlesCard
          articles={readKeywordArticles(keywordNews).slice(0, 8)}
          emptyMessage="No recent articles are available for this brand yet."
        />
        <EntityGoogleTrendCard
          option={buildTrendOption(trendData)}
          emptyMessage="Trend data is not available yet for this brand."
        />
      </div>
    </div>
  );
}

type BrandRelatedNewsPanelProps = {
  entityId: string;
  initialNews: EntityRecord[] | null;
};

export function BrandRelatedNewsPanel({ entityId, initialNews }: BrandRelatedNewsPanelProps) {
  const load = useCallback(() => getBrandRecentNews(entityId), [entityId]);
  const news = usePanelData(initialNews, load);

  if (news.status === "error") {
    return <EmptyStateCard>Related news could not be loaded.</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return <p role="status" className="text-sm text-[var(--sm-text-muted)]">Loading related news…</p>;
  }

  return <BrandNewsPanel items={news.data} />;
}
