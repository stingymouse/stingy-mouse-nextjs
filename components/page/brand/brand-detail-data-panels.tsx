"use client";

import { useCallback } from "react";

import {
  AnalyticsPanelSkeleton,
  usePanelData,
} from "@/components/page/shared/detail-panel-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  getBrandRecentNews,
  type BrandItemsListBundle,
  type EntityExperienceBundle,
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
  initialOverview: BrandOverviewData | null;
  locale?: SupportedLocale;
};

export function BrandGeneralPanel({
  entityId,
  initialOverview,
  locale,
}: BrandGeneralPanelProps) {
  const activeLocale = useLocaleOrDefault();
  const resolvedLocale = locale ?? activeLocale;
  const load = useCallback(() => getBrandOverviewData(entityId), [entityId]);
  const overview = usePanelData(initialOverview, load);
  const { popularItems, latestItems } =
    overview.status === "loaded" ? overview.data : emptyOverview;

  return (
    <BrandInfoPanel
      popularItems={popularItems}
      latestItems={latestItems}
      overviewStatus={overview.status === "loaded" ? undefined : overview.status}
      locale={resolvedLocale}
    />
  );
}

type BrandCatalogTabPanelProps = {
  entityId: string;
  families: EntityRecord[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
  initialCatalog: BrandItemsListBundle | null;
};

export function BrandCatalogTabPanel({
  entityId,
  families,
  selectedFamilyId,
  selectedYear,
  familyItems,
  initialCatalog,
}: BrandCatalogTabPanelProps) {
  return (
    <BrandCatalogPanel
      entityId={entityId}
      families={families}
      selectedFamilyId={selectedFamilyId}
      selectedYear={selectedYear}
      familyItems={familyItems}
      initialCatalog={initialCatalog}
    />
  );
}

type BrandDetailAnalyticsPanelProps = {
  entityId: string;
  title: string;
  initialAnalytics: BrandAnalyticsData | null;
  analyticsExperiences?: EntityExperienceBundle | null;
};

export function BrandDetailAnalyticsPanel({
  entityId,
  title,
  initialAnalytics,
  analyticsExperiences = null,
}: BrandDetailAnalyticsPanelProps) {
  const locale = useLocaleOrDefault();
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const load = useCallback(() => getBrandAnalyticsData(entityId), [entityId]);
  const analytics = usePanelData(initialAnalytics, load);

  if (analytics.status === "error") {
    return <EmptyStateCard>{brandCopy.analyticsError}</EmptyStateCard>;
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
      analyticsExperiences={analyticsExperiences}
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
  const locale = useLocaleOrDefault();
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const load = useCallback(() => getBrandRecentNews(entityId), [entityId]);
  const news = usePanelData(initialNews, load);

  if (news.status === "error") {
    return <EmptyStateCard>{brandCopy.newsError}</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return (
      <p role="status" className="text-sm text-[var(--sm-text-muted)]">
        {brandCopy.loadingNews}
      </p>
    );
  }

  return <BrandNewsPanel items={news.data} />;
}
