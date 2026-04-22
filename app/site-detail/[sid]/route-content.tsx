import { SiteDetailPage } from "@/components/page/site/site-detail-page";
import {
  getEntityDetail,
  getEntityExperiences,
  getItemsByIds,
  getSiteCategories,
  getSiteCount,
  getSiteNewsList,
  getSiteRatingRecords,
  getSiteRatingStats,
  getSiteRecentNews,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

type SearchParamsShape = Record<string, string | string[] | undefined>;

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function renderSiteDetailRoute(
  sid: string,
  rawView: string | undefined,
  searchParams: SearchParamsShape,
) {
  const currentView =
    rawView === "discussion" || rawView === "analytics" || rawView === "categories"
      ? rawView
      : "news";
  const currentNewsPage = parsePositiveInt(readString(searchParams.page), 1);
  const sort = readString(searchParams.sort) === "popular" ? "popular" : "created_at";
  const includeCrawled = readString(searchParams.includeCrawled) === "1";
  const selectedCategoryId = readString(searchParams.cid) ?? null;

  const [entity, stats, recentNews, newsList, experiences, countData, ratingRecords, categories] =
    await Promise.all([
      getEntityDetail("site", sid, currentView === "news"),
      getSiteRatingStats(sid),
      getSiteRecentNews(sid),
      currentView === "news"
        ? getSiteNewsList(sid, currentNewsPage, sort, includeCrawled)
        : Promise.resolve(null),
      currentView === "discussion"
        ? getEntityExperiences(sid)
        : Promise.resolve(null),
      currentView === "analytics" ? getSiteCount(sid) : Promise.resolve(null),
      currentView === "analytics"
        ? getSiteRatingRecords(sid)
        : Promise.resolve([]),
      currentView === "categories" ? getSiteCategories(sid) : Promise.resolve([]),
    ]);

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
    <SiteDetailPage
      entityId={sid}
      entity={entity}
      stats={stats}
      recentNews={recentNews}
      currentView={currentView}
      currentNewsPage={currentNewsPage}
      newsList={newsList}
      experiences={experiences}
      countData={countData}
      ratingRecords={ratingRecords}
      categories={categories}
      selectedCategory={selectedCategory}
      selectedCategoryItems={selectedItems}
    />
  );
}
