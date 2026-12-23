"use client";

import React from "react";

import { NewsDetailPage } from "@/components/page/news/news-detail-page";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityExperienceBundle,
  EntityRecord,
  NewsAnalyticsBundle,
  normalizeNewsDetailRecord,
} from "@/lib/stingy-mouse-api";

type NewsDetailRouteClientProps = {
  currentView: "overview" | "discussion" | "analytics";
  entityId: string;
  initialAnalytics: NewsAnalyticsBundle | null;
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
          `/news/detail/${encodeURIComponent(entityId)}?trackView=false`,
        );

        if (!cancelled) {
          setFetchedEntity({
            id: entityId,
            data: normalizeNewsDetailRecord(unwrapBackendData(response)),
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
    <NewsDetailPage
      entityId={entityId}
      entity={entity}
      initialAnalytics={initialAnalytics}
      experiences={initialExperiences}
      currentView={currentView}
    />
  );
}
