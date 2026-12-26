"use client";

import { useEffect, useRef, useState } from "react";

import { AnalyticsPanelSkeleton } from "@/components/page/shared/detail-panel-primitives";
import {
  getItemAnalyticsBundle,
  type EntityRecord,
  type ItemAnalyticsBundle,
} from "@/lib/stingy-mouse-api";
import { ItemAnalyticsSection } from "./item-analytics-section";

const EMPTY_ANALYTICS: ItemAnalyticsBundle = {
  itemStats: null,
  brandStats: null,
  pricingRecords: [],
};

type ItemDetailAnalyticsPanelProps = {
  entity: EntityRecord | null;
  entityId: string;
  initialAnalytics: ItemAnalyticsBundle | null;
};

type AnalyticsRequest = {
  entity: EntityRecord | null;
  entityId: string;
  promise: Promise<ItemAnalyticsBundle>;
};

export function ItemDetailAnalyticsPanel({
  entity,
  entityId,
  initialAnalytics,
}: ItemDetailAnalyticsPanelProps) {
  const requestRef = useRef<AnalyticsRequest | null>(null);
  const [loaded, setLoaded] = useState<{
    request: AnalyticsRequest;
    analytics: ItemAnalyticsBundle;
  } | null>(null);
  const analytics = initialAnalytics ?? (
    loaded?.request.entityId === entityId && loaded.request.entity === entity
      ? loaded.analytics
      : null
  );

  useEffect(() => {
    if (analytics) return;

    const previous = requestRef.current;
    const request = previous?.entityId === entityId && previous.entity === entity
      ? previous
      : { entity, entityId, promise: getItemAnalyticsBundle(entity, entityId) };
    requestRef.current = request;

    let cancelled = false;
    void request.promise.then((data) => {
      if (!cancelled) setLoaded({ request, analytics: data });
    }).catch((error: unknown) => {
      if (!cancelled) {
        console.error(error);
        setLoaded({ request, analytics: EMPTY_ANALYTICS });
      }
    });

    return () => { cancelled = true; };
  }, [analytics, entity, entityId]);

  if (analytics) {
    return <ItemAnalyticsSection entity={entity} analytics={analytics} />;
  }

  return <AnalyticsPanelSkeleton cards={3} />;
}
