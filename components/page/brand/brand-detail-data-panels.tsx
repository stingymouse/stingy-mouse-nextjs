"use client";

import { useCallback } from "react";

import {
  AnalyticsPanelSkeleton,
  usePanelData,
} from "@/components/page/shared/detail-panel-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  getBrandRecentNews,
  type BrandItemsListBundle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

import { BrandAnalyticsSection } from "./brand-analytics-section";
import { BrandCatalogPanel } from "./brand-catalog-panel";
import {
  getBrandAnalyticsData,
  getBrandOverviewData,
  type BrandAnalyticsData,
  type BrandOverviewData,
} from "./brand-detail-data";
import { BrandInfoPanel } from "./brand-info-panel";
import { BrandNewsPanel } from "./brand-news-panel";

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
  const { popularItems, latestItems } =
    overview.status === "loaded" ? overview.data : emptyOverview;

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

type BrandCatalogTabPanelProps = {
  entityId: string;
  initialCatalog: BrandItemsListBundle | null;
};

export function BrandCatalogTabPanel({
  entityId,
  initialCatalog,
}: BrandCatalogTabPanelProps) {
  return <BrandCatalogPanel entityId={entityId} initialCatalog={initialCatalog} />;
}

type BrandDetailAnalyticsPanelProps = {
  entityId: string;
  title: string;
  initialAnalytics: BrandAnalyticsData | null;
};

export function BrandDetailAnalyticsPanel({
  entityId,
  title,
  initialAnalytics,
}: BrandDetailAnalyticsPanelProps) {
  const load = useCallback(() => getBrandAnalyticsData(entityId), [entityId]);
  const analytics = usePanelData(initialAnalytics, load);

  if (analytics.status === "error") {
    return <EmptyStateCard>Brand analytics could not be loaded.</EmptyStateCard>;
  }
  if (analytics.status === "loading") {
    return <AnalyticsPanelSkeleton />;
  }

  const { countData, stats, latestRatedItems, scoreGroup } = analytics.data;
  return (
    <BrandAnalyticsSection
      title={title}
      stats={stats}
      countData={countData}
      latestRatedItems={latestRatedItems}
      scoreGroup={scoreGroup}
    />
  );
}

type BrandRelatedNewsPanelProps = {
  entityId: string;
  initialNews: EntityRecord[] | null;
};

export function BrandRelatedNewsPanel({
  entityId,
  initialNews,
}: BrandRelatedNewsPanelProps) {
  const load = useCallback(() => getBrandRecentNews(entityId), [entityId]);
  const news = usePanelData(initialNews, load);

  if (news.status === "error") {
    return <EmptyStateCard>Related news could not be loaded.</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return (
      <p role="status" className="text-sm text-[var(--sm-text-muted)]">
        Loading related news…
      </p>
    );
  }

  return <BrandNewsPanel items={news.data} />;
}
