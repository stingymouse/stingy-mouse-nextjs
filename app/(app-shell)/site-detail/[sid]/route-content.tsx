import { notFound } from "next/navigation";

import {
  buildCategoryTree,
  collectCategorySubtreeItemIds,
  findTaxonomyNode,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";
import {
  getSiteAnalyticsData,
  getSiteOverviewData,
} from "@/components/page/site/site-detail-data";
import { resolveSiteActiveTab } from "@/components/page/site/site-detail-page.helpers";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  buildEntityKeywordCandidates,
  getEntityDetail,
  getEntityExperiences,
  getItemsByIds,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getSiteNewsList,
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
  const currentView = resolveSiteActiveTab(
    rawView ?? (legacyNewsFilters ? "news" : undefined),
  );
  const currentNewsPage = parsePositiveInt(readString(searchParams.page), 1);
  const sort = readString(searchParams.sort) === "popular" ? "popular" : "created_at";
  const includeCrawled = readString(searchParams.includeCrawled) === "1";
  const selectedCategoryId = readString(searchParams.cid) ?? null;

  const entityPromise = getEntityDetail("site", sid, true);
  const showOverview = currentView === "categories" || currentView === "discussion";
  const overviewPromise = showOverview ? getSiteOverviewData(sid) : Promise.resolve(null);
  const newsListPromise =
    currentView === "news"
      ? getSiteNewsList(sid, currentNewsPage, sort, includeCrawled)
      : Promise.resolve(null);
  const analyticsPromise =
    currentView === "analytics" ? getSiteAnalyticsData(sid) : Promise.resolve(null);
  const experiencesPromise = getEntityExperiences(sid);

  const entity = await entityPromise;
  const keywordCandidates = buildEntityKeywordCandidates(entity);

  const [overview, newsList, experiences, analytics, trendData, keywordNews] =
    await Promise.all([
      overviewPromise,
      newsListPromise,
      experiencesPromise,
      analyticsPromise,
      keywordCandidates.length
        ? getKeywordTrendByCandidates(keywordCandidates)
        : Promise.resolve(null),
      keywordCandidates.length
        ? getKeywordNewsByCandidates(keywordCandidates)
        : Promise.resolve(null),
    ]);

  const categories = overview?.categories ?? [];
  const selectedCategory =
    showOverview && selectedCategoryId
      ? categories.find((category) => resolveEntityId(category) === selectedCategoryId) ??
        null
      : null;
  const selectedCategoryNode =
    showOverview && selectedCategory
      ? findTaxonomyNode(
          buildCategoryTree(categories),
          resolveEntityId(selectedCategory),
        )
      : null;
  const selectedCategoryItemIds = selectedCategoryNode
    ? collectCategorySubtreeItemIds(selectedCategoryNode)
    : showOverview && selectedCategory && Array.isArray(selectedCategory.items)
      ? selectedCategory.items.filter(
          (entry): entry is string =>
            typeof entry === "string" && entry.trim().length > 0,
        )
      : [];
  const selectedItems =
    selectedCategoryItemIds.length > 0
      ? await getItemsByIds(selectedCategoryItemIds)
      : [];

  return (
    <SiteDetailRouteClient
      entityId={sid}
      initialEntity={entity}
      initialStats={analytics?.stats ?? null}
      initialRecentNews={overview?.recentNews ?? []}
      initialPopularNews={overview?.popularNews ?? []}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
      initialNewsList={newsList}
      initialExperiences={experiences}
      initialCountData={analytics?.countData ?? null}
      initialRatingRecords={analytics?.ratingRecords ?? []}
      initialScoreGroup={analytics?.scoreGroup ?? null}
      initialAnalyticsExperiences={analytics?.analyticsExperiences ?? null}
      initialTrendData={trendData}
      initialKeywordNews={keywordNews}
      initialCategories={categories}
      initialSelectedCategory={selectedCategory}
      initialSelectedCategoryId={selectedCategoryId}
      initialSelectedCategoryItems={selectedItems}
    />
  );
}
