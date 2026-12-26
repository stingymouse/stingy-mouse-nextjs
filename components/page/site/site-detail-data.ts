import {
  getEntityExperiences,
  getRatingScoreGroup,
  getSiteCategories,
  getSiteCount,
  getSiteNewsList,
  getSitePopularNews,
  getSiteRatingRecords,
  getSiteRatingStats,
  getSiteRecentNews,
  type EntityExperienceBundle,
  type EntityRecord,
  type SiteNewsListBundle,
  type StatsRecord,
} from "@/lib/stingy-mouse-api";

export type SiteOverviewData = {
  categories: EntityRecord[];
  popularNews: EntityRecord[];
  recentNews: EntityRecord[];
};

export type SiteAnalyticsData = {
  stats: StatsRecord | null;
  countData: EntityRecord | null;
  ratingRecords: EntityRecord[];
  scoreGroup: StatsRecord | null;
  analyticsExperiences: EntityExperienceBundle | null;
};

export async function getSiteOverviewData(siteId: string): Promise<SiteOverviewData> {
  const [categories, popularNews, recentNews] = await Promise.all([
    getSiteCategories(siteId),
    getSitePopularNews(siteId),
    getSiteRecentNews(siteId),
  ]);

  return { categories, popularNews, recentNews };
}

export async function getSiteAnalyticsData(siteId: string): Promise<SiteAnalyticsData> {
  const [stats, countData, ratingRecords, scoreGroup, analyticsExperiences] =
    await Promise.all([
      getSiteRatingStats(siteId),
      getSiteCount(siteId),
      getSiteRatingRecords(siteId),
      getRatingScoreGroup(siteId),
      getEntityExperiences(siteId),
    ]);

  return {
    stats,
    countData,
    ratingRecords,
    scoreGroup,
    analyticsExperiences,
  };
}

export async function getSiteDealsData(
  siteId: string,
  page = 1,
  sort = "created_at",
  includeCrawled = false,
): Promise<SiteNewsListBundle> {
  return getSiteNewsList(siteId, page, sort, includeCrawled);
}
