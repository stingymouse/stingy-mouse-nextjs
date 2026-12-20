import { notFound } from "next/navigation";

import { buildItemRecommendations } from "@/components/page/item/item-detail-page";
import { ItemDetailRouteClient } from "./item-detail-route-client";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  EntityExperienceBundle,
  ItemAnalyticsBundle,
  getEntityDetail,
  getEntityExperiences,
  getItemAnalyticsBundle,
  getItemNewsList,
} from "@/lib/stingy-mouse-api";

type SearchParamsShape = Record<string, string | string[] | undefined>;

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const emptyAnalytics: ItemAnalyticsBundle = {
  itemStats: null,
  brandStats: null,
  pricingRecords: [],
  recentBrandNews: [],
};

export async function renderItemDetailRoute(
  iid: string,
  rawView: string | undefined,
  searchParams: SearchParamsShape,
) {
  if (!isSafeEntityParam(iid)) {
    notFound();
  }

  const currentView =
    rawView === "discussion" || rawView === "analytics" || rawView === "news" || rawView === "resources"
      ? rawView
      : "overview";
  const currentNewsPage = parsePositiveInt(readString(searchParams.page), 1);
  const sort = readString(searchParams.sort) === "popular" ? "popular" : "created_at";
  const includeCrawled = readString(searchParams.includeCrawled) === "1";

  // Start iid-only fetches in parallel with entity detail
  const entityPromise = getEntityDetail("item", iid, true);
  const experiencesPromise =
    currentView === "overview" || currentView === "discussion"
      ? getEntityExperiences(iid)
      : Promise.resolve(null as EntityExperienceBundle | null);
  const newsListPromise =
    currentView === "news"
      ? getItemNewsList(iid, currentNewsPage, sort, includeCrawled)
      : Promise.resolve(null);

  const entity = await entityPromise;

  const [analytics, recommendations, experiences, newsList] = await Promise.all([
    currentView === "analytics"
      ? getItemAnalyticsBundle(entity, iid)
      : Promise.resolve(emptyAnalytics),
    currentView === "resources"
      ? buildItemRecommendations(entity)
      : Promise.resolve([]),
    experiencesPromise,
    newsListPromise,
  ]);

  return (
    <ItemDetailRouteClient
      entityId={iid}
      initialEntity={entity}
      initialAnalytics={analytics}
      initialRecommendations={recommendations}
      initialExperiences={experiences}
      initialNewsList={newsList}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
    />
  );
}
