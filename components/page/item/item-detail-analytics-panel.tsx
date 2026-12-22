"use client";

import { useEffect, useRef, useState } from "react";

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
  recentBrandNews: [],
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

  return (
    <div aria-busy="true" aria-label="Analytics" role="status" className="space-y-6 motion-safe:animate-pulse">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
      </div>
      <div className="h-80 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
    </div>
  );
}
