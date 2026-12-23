import {
  buildEntityKeywordCandidates,
  getBrandCount,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getBrandRatingStats,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  type EntityRecord,
  type StatsRecord,
} from "@/lib/stingy-mouse-api";

export type BrandOverviewData = {
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
};

export type BrandAnalyticsData = {
  countData: EntityRecord | null;
  stats: StatsRecord | null;
  latestRatedItems: EntityRecord[];
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
};

export async function getBrandOverviewData(entityId: string): Promise<BrandOverviewData> {
  const [popularItems, latestItems] = await Promise.all([
    getBrandPopularItems(entityId),
    getBrandLatestItems(entityId),
  ]);

  return { popularItems, latestItems };
}

export async function getBrandAnalyticsData(
  entityId: string,
  entity: EntityRecord | null | Promise<EntityRecord | null>,
): Promise<BrandAnalyticsData> {
  const keywordData = Promise.resolve(entity).then(buildEntityKeywordCandidates).then(async (candidates) => {
    if (!candidates.length) {
      return { trendData: null, keywordNews: null };
    }

    const [trendData, keywordNews] = await Promise.all([
      getKeywordTrendByCandidates(candidates),
      getKeywordNewsByCandidates(candidates),
    ]);
    return { trendData, keywordNews };
  });

  const [countData, stats, latestRatedItems, external] = await Promise.all([
    getBrandCount(entityId),
    getBrandRatingStats(entityId),
    getBrandLatestRatedItems(entityId),
    keywordData,
  ]);

  return { countData, stats, latestRatedItems, ...external };
}
