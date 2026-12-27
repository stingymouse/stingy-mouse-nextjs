"use client";

import React from "react";

import { SiteDetailPage } from "@/components/page/site/site-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  SiteNewsListBundle,
  StatsRecord,
} from "@/lib/stingy-mouse-api";

type SiteDetailRouteClientProps = {
  currentNewsPage: number;
  currentView: "news" | "discussion" | "analytics" | "categories";
  entityId: string;
  initialAnalyticsExperiences: EntityExperienceBundle | null;
  initialCategories: EntityRecord[];
  initialCountData: EntityRecord | null;
  initialEntity: EntityRecord | null;
  initialExperiences: EntityExperienceBundle | null;
  initialKeywordNews: EntityRecord | null;
  initialNewsList: SiteNewsListBundle | null;
  initialPopularNews?: EntityRecord[];
  initialRatingRecords: EntityRecord[];
  initialRecentNews: EntityRecord[];
  initialScoreGroup: StatsRecord | null;
  initialSelectedCategory: EntityRecord | null;
  initialSelectedCategoryId?: string | null;
  initialSelectedCategoryItems: EntityRecord[];
  initialStats: StatsRecord | null;
  initialTrendData: EntityRecord | null;
};

export function SiteDetailRouteClient({
  currentNewsPage,
  currentView,
  entityId,
  initialAnalyticsExperiences,
  initialCategories,
  initialCountData,
  initialEntity,
  initialExperiences,
  initialKeywordNews,
  initialNewsList,
  initialPopularNews = [],
  initialRatingRecords,
  initialRecentNews,
  initialScoreGroup,
  initialSelectedCategory,
  initialSelectedCategoryId = null,
  initialSelectedCategoryItems,
  initialStats,
  initialTrendData,
}: SiteDetailRouteClientProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const [fetchedEntity, setFetchedEntity] = React.useState<{
    id: string;
    data: EntityRecord | null;
  } | null>(null);
  const entity =
    initialEntity ?? (fetchedEntity?.id === entityId ? fetchedEntity.data : null);

  React.useEffect(() => {
    if (entity || !auth.profile) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
          `/site/detail/${encodeURIComponent(entityId)}?trackView=false`,
        );

        if (!cancelled) {
          setFetchedEntity({
            id: entityId,
            data: unwrapBackendData(response),
          });
        }
      } catch (error) {
        console.error(error);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [auth.profile, entity, entityId]);

  return (
    <SiteDetailPage
      entityId={entityId}
      entity={entity}
      stats={initialStats}
      recentNews={initialRecentNews}
      popularNews={initialPopularNews}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
      newsList={initialNewsList}
      experiences={initialExperiences}
      countData={initialCountData}
      ratingRecords={initialRatingRecords}
      scoreGroup={initialScoreGroup}
      analyticsExperiences={initialAnalyticsExperiences}
      trendData={initialTrendData}
      keywordNews={initialKeywordNews}
      categories={initialCategories}
      selectedCategory={initialSelectedCategory}
      selectedCategoryId={initialSelectedCategoryId}
      selectedCategoryItems={initialSelectedCategoryItems}
      locale={locale}
    />
  );
}
