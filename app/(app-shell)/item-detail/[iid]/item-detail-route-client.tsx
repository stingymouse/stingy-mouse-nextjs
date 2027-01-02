"use client";

import React from "react";

import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  ItemAnalyticsBundle,
  ItemNewsListBundle,
} from "@/lib/stingy-mouse-api";

type ItemDetailRouteClientProps = {
  currentNewsPage: number;
  currentView:
    | "overview"
    | "discussion"
    | "analytics"
    | "news"
    | "resources"
    | "scraping";
  entityId: string;
  initialAnalytics: ItemAnalyticsBundle | null;
  initialEntity: EntityRecord | null;
  initialExperiences: EntityExperienceBundle | null;
  initialNewsList: ItemNewsListBundle | null;
  initialRecommendations: EntityRecord[] | null;
};

export function ItemDetailRouteClient({
  currentNewsPage,
  currentView,
  entityId,
  initialAnalytics,
  initialEntity,
  initialExperiences,
  initialNewsList,
  initialRecommendations,
}: ItemDetailRouteClientProps) {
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
          `/item/detail/${encodeURIComponent(entityId)}?trackView=false`,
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
    <ItemDetailPage
      entityId={entityId}
      entity={entity}
      analytics={initialAnalytics}
      recommendations={initialRecommendations}
      experiences={initialExperiences}
      newsList={initialNewsList}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
      showScrapingTab={Boolean(auth.profile)}
      locale={locale}
    />
  );
}
