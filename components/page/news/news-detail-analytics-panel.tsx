"use client";

import { useEffect, useRef, useState } from "react";

import { NewsAnalyticsSection } from "@/components/page/news/news-analytics-section";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  getNewsAnalyticsBundle,
  type EntityRecord,
  type NewsAnalyticsBundle,
} from "@/lib/stingy-mouse-api";

const EMPTY_ANALYTICS: NewsAnalyticsBundle = {
  itemStats: null,
  siteStats: null,
  pricingRecords: [],
};

type NewsDetailAnalyticsPanelProps = {
  entity: EntityRecord | null;
  initialAnalytics: NewsAnalyticsBundle | null;
};

export function NewsDetailAnalyticsPanel({ entity, initialAnalytics }: NewsDetailAnalyticsPanelProps) {
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
  const [loadedAnalytics, setLoadedAnalytics] = useState<NewsAnalyticsBundle | null>(null);
  const requestRef = useRef<Promise<NewsAnalyticsBundle> | null>(null);
  const analytics = initialAnalytics ?? loadedAnalytics ?? (entity ? null : EMPTY_ANALYTICS);

  useEffect(() => {
    if (!entity || initialAnalytics || loadedAnalytics) return;

    let cancelled = false;
    requestRef.current ??= getNewsAnalyticsBundle(entity);

    void requestRef.current.then((data) => {
      if (!cancelled) setLoadedAnalytics(data);
    }).catch((error: unknown) => {
      if (!cancelled) {
        console.error(error);
        setLoadedAnalytics(EMPTY_ANALYTICS);
      }
    });

    return () => { cancelled = true; };
  }, [entity, initialAnalytics, loadedAnalytics]);

  if (analytics) {
    return <NewsAnalyticsSection entity={entity} analytics={analytics} />;
  }

  return (
    <div aria-busy="true" aria-label={messages.page.tabs.analytics} role="status" className="space-y-5 motion-safe:animate-pulse">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="h-80 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        <div className="h-80 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
      </div>
    </div>
  );
}
