"use client";

import React from "react";

import { NewsDetailPage } from "@/components/page/news/news-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  NewsAnalyticsBundle,
} from "@/lib/stingy-mouse-api";

type NewsDetailRouteClientProps = {
  currentView: "overview" | "discussion" | "analytics";
  entityId: string;
  initialAnalytics: NewsAnalyticsBundle;
  initialEntity: EntityRecord | null;
  initialExperiences: EntityExperienceBundle | null;
};

export function NewsDetailRouteClient({
  currentView,
  entityId,
  initialAnalytics,
  initialEntity,
  initialExperiences,
}: NewsDetailRouteClientProps) {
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
          `/news/detail/${encodeURIComponent(entityId)}?trackView=false`,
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
    <NewsDetailPage
      entityId={entityId}
      entity={entity}
      analytics={initialAnalytics}
      experiences={initialExperiences}
      currentView={currentView}
    />
  );
}
