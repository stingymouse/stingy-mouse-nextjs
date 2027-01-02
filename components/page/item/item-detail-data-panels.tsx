"use client";

import { useCallback } from "react";

import { usePanelData } from "@/components/page/shared/detail-panel-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  getItemNewsList,
  getItemRecommend,
  type EntityRecord,
  type ItemNewsListBundle,
} from "@/lib/stingy-mouse-api";
import type { parseResourceLinks } from "./item-detail-page.helpers";
import { ItemNewsPanel, ItemResourcesPanel } from "./item-detail-panels";

type ItemDetailNewsPanelProps = {
  entityId: string;
  currentNewsPage: number;
  initialNewsList: ItemNewsListBundle | null;
  locale?: SupportedLocale;
};

export function ItemDetailNewsPanel({
  entityId,
  currentNewsPage,
  initialNewsList,
  locale,
}: ItemDetailNewsPanelProps) {
  const activeLocale = useLocaleOrDefault();
  const resolvedLocale = locale ?? activeLocale;
  const brandCopy = getEntityDetailMessages(resolvedLocale).brandDetail;

  const load = useCallback(() => {
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const sort = params?.get("sort") === "popular" ? "popular" : "created_at";
    const includeCrawled = params?.get("includeCrawled") === "1";
    return getItemNewsList(entityId, currentNewsPage, sort, includeCrawled);
  }, [currentNewsPage, entityId]);

  const news = usePanelData(initialNewsList, load);

  if (news.status === "error") {
    return <EmptyStateCard>{brandCopy.newsError}</EmptyStateCard>;
  }
  if (news.status === "loading") {
    return (
      <p role="status" className="text-sm text-[var(--sm-text-muted)]">
        {brandCopy.loadingNews}
      </p>
    );
  }

  return (
    <ItemNewsPanel
      entityId={entityId}
      newsList={news.data}
      currentNewsPage={currentNewsPage}
      locale={resolvedLocale}
    />
  );
}

type ItemDetailResourcesPanelProps = {
  entityId: string;
  itemName: string | null;
  latestNews: EntityRecord | null;
  latestNewsId: string;
  latestNewsPrice: string | null;
  latestNewsUpdated: string | null;
  resources: ReturnType<typeof parseResourceLinks>;
  initialRecommendations: EntityRecord[] | null;
  locale?: SupportedLocale;
};

export function ItemDetailResourcesPanel({
  entityId,
  itemName,
  latestNews,
  latestNewsId,
  latestNewsPrice,
  latestNewsUpdated,
  resources,
  initialRecommendations,
  locale,
}: ItemDetailResourcesPanelProps) {
  const activeLocale = useLocaleOrDefault();
  const resolvedLocale = locale ?? activeLocale;

  const load = useCallback(async () => {
    if (!itemName) {
      return [] as EntityRecord[];
    }
    return (await getItemRecommend(itemName)) ?? [];
  }, [itemName]);

  const recommendationsState = usePanelData(initialRecommendations, load);
  const ebayCards =
    recommendationsState.status === "loaded"
      ? recommendationsState.data.slice(0, 6)
      : [];

  return (
    <ItemResourcesPanel
      entityId={entityId}
      latestNews={latestNews}
      latestNewsId={latestNewsId}
      latestNewsPrice={latestNewsPrice}
      latestNewsUpdated={latestNewsUpdated}
      resources={resources}
      ebayCards={ebayCards}
      locale={resolvedLocale}
    />
  );
}
