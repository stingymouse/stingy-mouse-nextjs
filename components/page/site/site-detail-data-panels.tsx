"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AnalyticsPanelSkeleton,
  usePanelData,
} from "@/components/page/shared/detail-panel-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  buildCategoryTree,
  collectCategorySubtreeItemIds,
  findTaxonomyNode,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";
import { useAuthOrGuest } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  getItemsByIds,
  resolveEntityId,
  type EntityRecord,
  type SiteNewsListBundle,
} from "@/lib/stingy-mouse-api";
import { fetchTaxonomyCategories } from "@/lib/taxonomy-api";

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
  selectedCategoryId?: string | null;
  selectedCategoryItems: EntityRecord[];
  initialOverview: SiteOverviewData | null;
};

export function SiteGeneralPanel({
  entityId,
  selectedCategory,
  selectedCategoryId = null,
  selectedCategoryItems,
  initialOverview,
}: SiteGeneralPanelProps) {
  const auth = useAuthOrGuest();
  const isAuthenticated = Boolean(auth.user || auth.profile);
  const load = useCallback(() => getSiteOverviewData(entityId), [entityId]);
  const overview = usePanelData(initialOverview, load);
  const { categories: overviewCategories, popularNews, recentNews } =
    overview.status === "loaded" ? overview.data : emptyOverview;

  const [authCategories, setAuthCategories] = useState<EntityRecord[] | null>(
    null,
  );
  const [resolvedItemsState, setResolvedItemsState] = useState<{
    categoryId: string;
    items: EntityRecord[];
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;
    fetchTaxonomyCategories(entityId)
      .then((list) => {
        if (!cancelled) {
          setAuthCategories(list);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthCategories([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [entityId, isAuthenticated]);

  const categories = useMemo(
    () => (isAuthenticated ? (authCategories ?? overviewCategories) : []),
    [authCategories, isAuthenticated, overviewCategories],
  );

  const activeCategory = useMemo(() => {
    if (!isAuthenticated) {
      return null;
    }
    if (selectedCategoryId) {
      return (
        categories.find(
          (entry) => resolveEntityId(entry) === selectedCategoryId,
        ) ?? selectedCategory
      );
    }
    return selectedCategory;
  }, [categories, isAuthenticated, selectedCategory, selectedCategoryId]);

  const activeCategoryId = activeCategory
    ? resolveEntityId(activeCategory, "")
    : null;

  const activeCategoryItemIds = useMemo(() => {
    if (!isAuthenticated || !activeCategoryId) {
      return [];
    }
    const tree = buildCategoryTree(categories);
    const node = findTaxonomyNode(tree, activeCategoryId);
    return node ? collectCategorySubtreeItemIds(node) : [];
  }, [activeCategoryId, categories, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !activeCategoryId || activeCategoryItemIds.length === 0) {
      return;
    }

    let cancelled = false;
    getItemsByIds(activeCategoryItemIds)
      .then((items) => {
        if (!cancelled) {
          setResolvedItemsState({ categoryId: activeCategoryId, items });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedItemsState({ categoryId: activeCategoryId, items: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategoryId, activeCategoryItemIds, isAuthenticated]);

  const activeItems =
    isAuthenticated && activeCategoryId
      ? activeCategoryItemIds.length === 0
        ? []
        : resolvedItemsState?.categoryId === activeCategoryId
          ? resolvedItemsState.items
          : selectedCategoryItems
      : [];

  return (
    <SiteCategorySection
      entityId={entityId}
      categories={categories}
      selectedCategory={activeCategory}
      selectedItems={activeItems}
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
  const locale = useLocaleOrDefault();
  const siteCopy = getEntityDetailMessages(locale).siteDetail;
  const load = useCallback(() => getSiteAnalyticsData(entityId), [entityId]);
  const analytics = usePanelData(initialAnalytics, load);

  if (analytics.status === "error") {
    return <EmptyStateCard>{siteCopy.analyticsError}</EmptyStateCard>;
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
  const locale = useLocaleOrDefault();
  const siteCopy = getEntityDetailMessages(locale).siteDetail;
  const load = useCallback(
    () => getSiteDealsData(entityId, currentNewsPage),
    [entityId, currentNewsPage],
  );
  const news = usePanelData(initialNewsList, load);

  if (news.status === "error") {
    return <EmptyStateCard>{siteCopy.newsError}</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return (
      <p role="status" className="text-sm text-[var(--sm-text-muted)]">
        {siteCopy.loadingNews}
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
