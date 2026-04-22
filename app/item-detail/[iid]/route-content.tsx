import { ItemDetailPage, buildItemRecommendations } from "@/components/page/item/item-detail-page";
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
  const parsed = value ? Number.parseInt(value, 10) : NaN;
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
  const currentView =
    rawView === "discussion" || rawView === "analytics" || rawView === "news"
      ? rawView
      : "overview";
  const currentNewsPage = parsePositiveInt(readString(searchParams.page), 1);
  const sort = readString(searchParams.sort) === "popular" ? "popular" : "created_at";

  const entity = await getEntityDetail("item", iid, currentView === "overview");

  const [analytics, recommendations, experiences, newsList] = await Promise.all([
    currentView === "analytics"
      ? getItemAnalyticsBundle(entity)
      : Promise.resolve(emptyAnalytics),
    currentView === "overview"
      ? buildItemRecommendations(entity)
      : Promise.resolve([]),
    currentView === "discussion"
      ? getEntityExperiences(iid)
      : Promise.resolve(null as EntityExperienceBundle | null),
    currentView === "news"
      ? getItemNewsList(iid, currentNewsPage, sort)
      : Promise.resolve(null),
  ]);

  return (
    <ItemDetailPage
      entityId={iid}
      entity={entity}
      analytics={analytics}
      recommendations={recommendations}
      experiences={experiences}
      newsList={newsList}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
    />
  );
}
