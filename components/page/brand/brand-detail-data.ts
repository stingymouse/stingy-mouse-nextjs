import {
  getBrandCount,
  getBrandItems,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getBrandRatingStats,
  getRatingScoreGroup,
  type BrandItemsListBundle,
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
  scoreGroup: StatsRecord | null;
};

export async function getBrandOverviewData(entityId: string): Promise<BrandOverviewData> {
  const [popularItems, latestItems] = await Promise.all([
    getBrandPopularItems(entityId),
    getBrandLatestItems(entityId),
  ]);

  return { popularItems, latestItems };
}

export async function getBrandAnalyticsData(entityId: string): Promise<BrandAnalyticsData> {
  const [countData, stats, latestRatedItems, scoreGroup] = await Promise.all([
    getBrandCount(entityId),
    getBrandRatingStats(entityId),
    getBrandLatestRatedItems(entityId),
    getRatingScoreGroup(entityId),
  ]);

  return { countData, stats, latestRatedItems, scoreGroup };
}

export async function getBrandCatalogData(
  entityId: string,
  page = 1,
  sort = "year",
): Promise<BrandItemsListBundle> {
  return getBrandItems(entityId, page, sort);
}
