import { notFound } from "next/navigation";

import { resolveSiteActiveTab } from "@/components/page/site/site-detail-page.helpers";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  buildEntityKeywordCandidates,
  getEntityDetail,
  getEntityExperiences,
  getItemsByIds,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getRatingScoreGroup,
  getSiteCategories,
  getSiteCount,
  getSiteNewsList,
  getSiteRatingRecords,
  getSiteRatingStats,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import { SiteDetailRouteClient } from "./site-detail-route-client";

type SearchParamsShape = Record<string, string | string[] | undefined>;

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function renderSiteDetailRoute(
  sid: string,
  rawView: string | undefined,
  searchParams: SearchParamsShape,
) {
  if (!isSafeEntityParam(sid)) {
    notFound();
  }

  // Older Related News links used the base site route with these filters.
  const legacyNewsFilters = ["page", "sort", "includeCrawled"].some(
    (key) => searchParams[key] !== undefined,
  );
  const currentView = resolveSiteActiveTab(rawView ?? (legacyNewsFilters ? "news" : undefined));
  const currentNewsPage = parsePositiveInt(readString(searchParams.page), 1);
  const sort = readString(searchParams.sort) === "popular" ? "popular" : "created_at";
  const includeCrawled = readString(searchParams.includeCrawled) === "1";
  const selectedCategoryId = readString(searchParams.cid) ?? null;
  // Start independent sid-only fetches in parallel with entity detail
  const entityPromise = getEntityDetail("site", sid, true);
  const statsPromise =
    currentView === "analytics" ? getSiteRatingStats(sid) : Promise.resolve(null);
  const newsListPromise =
    currentView === "news"
      ? getSiteNewsList(sid, currentNewsPage, sort, includeCrawled)
      : Promise.resolve(null);
  const experiencesPromise =
    currentView === "discussion"
      ? getEntityExperiences(sid)
      : Promise.resolve(null);
  const countDataPromise =
    currentView === "analytics" ? getSiteCount(sid) : Promise.resolve(null);
  const ratingRecordsPromise =
    currentView === "analytics" ? getSiteRatingRecords(sid) : Promise.resolve([]);
  const categoriesPromise =
    currentView === "categories" ? getSiteCategories(sid) : Promise.resolve([]);
  const scoreGroupPromise =
    currentView === "analytics" ? getRatingScoreGroup(sid) : Promise.resolve(null);
  const analyticsExperiencesPromise =
    currentView === "analytics" ? getEntityExperiences(sid) : Promise.resolve(null);

  const entity = await entityPromise;
  const keywordCandidates = currentView === "analytics" ? buildEntityKeywordCandidates(entity) : [];

  const [
    stats,
    newsList,
    experiences,
    countData,
    ratingRecords,
    categories,
    scoreGroup,
    analyticsExperiences,
    trendData,
    keywordNews,
  ] = await Promise.all([
    statsPromise,
    newsListPromise,
    experiencesPromise,
    countDataPromise,
    ratingRecordsPromise,
    categoriesPromise,
    scoreGroupPromise,
    analyticsExperiencesPromise,
    keywordCandidates.length
      ? getKeywordTrendByCandidates(keywordCandidates)
      : Promise.resolve(null),
    keywordCandidates.length
      ? getKeywordNewsByCandidates(keywordCandidates)
      : Promise.resolve(null),
  ]);

  // NOTE: The previous implementation attempted to fetch a fresh page count
  // via `getSiteNewsCount`.  That helper does not exist in the current API,
  // so we simply use the `totalCount` that comes back from `getSiteNewsList`.

  const selectedCategory =
    currentView === "categories" && selectedCategoryId
      ? categories.find((category) => resolveEntityId(category) === selectedCategoryId) ?? null
      : null;
  const selectedItems =
    currentView === "categories" &&
    selectedCategory &&
    Array.isArray(selectedCategory.items)
      ? await getItemsByIds(
          selectedCategory.items.filter(
            (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
          ),
        )
      : [];

  return (
    <SiteDetailRouteClient
      entityId={sid}
      initialEntity={entity}
      initialStats={stats}
      initialRecentNews={[]}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
      initialNewsList={newsList}
      initialExperiences={experiences}
      initialCountData={countData}
      initialRatingRecords={ratingRecords}
      initialScoreGroup={scoreGroup}
      initialAnalyticsExperiences={analyticsExperiences}
      initialTrendData={trendData}
      initialKeywordNews={keywordNews}
      initialCategories={categories}
      initialSelectedCategory={selectedCategory}
      initialSelectedCategoryItems={selectedItems}
    />
  );
}
