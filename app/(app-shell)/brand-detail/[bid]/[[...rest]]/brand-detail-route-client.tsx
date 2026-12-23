"use client";

import React from "react";

import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
} from "@/lib/stingy-mouse-api";

type BrandDetailRouteClientProps = {
  currentView: "info" | "family" | "discussion" | "analytics" | "news";
  entityId: string;
  initialCountData: EntityRecord | null;
  initialEntity: EntityRecord | null;
  initialExperiences: EntityExperienceBundle | null;
  initialFamilies: EntityRecord[];
  initialFamilyItems: EntityRecord[];
  initialKeywordNews: EntityRecord | null;
  initialLatestItems: EntityRecord[];
  initialLatestRatedItems: EntityRecord[];
  initialPopularItems: EntityRecord[];
  initialRecentNews: EntityRecord[];
  initialSelectedFamilyId: string | null;
  initialSelectedYear: string | null;
  initialStats: StatsRecord | null;
  initialTrendData: EntityRecord | null;
};

export function BrandDetailRouteClient({
  currentView,
  entityId,
  initialCountData,
  initialEntity,
  initialExperiences,
  initialFamilies,
  initialFamilyItems,
  initialKeywordNews,
  initialLatestItems,
  initialLatestRatedItems,
  initialPopularItems,
  initialRecentNews,
  initialSelectedFamilyId,
  initialSelectedYear,
  initialStats,
  initialTrendData,
}: BrandDetailRouteClientProps) {
  const auth = useAuth();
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
          `/brand/detail/${encodeURIComponent(entityId)}?trackView=false`,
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
    <BrandDetailPage
      entityId={entityId}
      entity={entity}
      families={initialFamilies}
      popularItems={initialPopularItems}
      latestItems={initialLatestItems}
      recentNews={initialRecentNews}
      selectedFamilyId={initialSelectedFamilyId}
      selectedYear={initialSelectedYear}
      familyItems={initialFamilyItems}
      experiences={initialExperiences}
      countData={initialCountData}
      stats={initialStats}
      latestRatedItems={initialLatestRatedItems}
      trendData={initialTrendData}
      keywordNews={initialKeywordNews}
      currentView={currentView}
    />
  );
}
