"use client";

import React from "react";

import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  ItemAnalyticsBundle,
  ItemNewsListBundle,
} from "@/lib/stingy-mouse-api";

type ItemDetailRouteClientProps = {
  currentNewsPage: number;
  currentView: "overview" | "discussion" | "analytics" | "news" | "resources";
  entityId: string;
  initialAnalytics: ItemAnalyticsBundle;
  initialEntity: EntityRecord | null;
  initialExperiences: EntityExperienceBundle | null;
  initialNewsList: ItemNewsListBundle | null;
  initialRecommendations: EntityRecord[];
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
  const [entity, setEntity] = React.useState<EntityRecord | null>(initialEntity);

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
          setEntity(unwrapBackendData(response));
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
    />
  );
}
