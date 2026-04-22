export type EntityKind = "news" | "item" | "site" | "brand";
export type LegacyEntity = Record<string, unknown>;
export type LegacyStats = Record<string, unknown>;
export type EntityExperienceBundle = {
  all: LegacyEntity[];
  self: LegacyEntity[] | null;
};
export type SiteNewsListBundle = {
  items: LegacyEntity[];
  totalCount: number | null;
  sort: string;
  includeCrawled: boolean;
};
export type ItemNewsListBundle = {
  items: LegacyEntity[];
  totalCount: number | null;
  sort: string;
};
export type BrandItemsListBundle = {
  items: LegacyEntity[];
  totalCount: number | null;
  sort: string;
};
export type SearchCountsBundle = {
  news: number;
  items: number;
  sites: number;
  brands: number;
};
export type SearchResultsBundle = {
  items: LegacyEntity[];
  totalCount: number | null;
  page: number;
};
export type SiteCategoriesBundle = {
  categories: LegacyEntity[];
  selectedCategory: LegacyEntity | null;
  selectedItems: LegacyEntity[];
};

export type UserProfileBundle = {
  user: LegacyEntity | null;
  stats: LegacyStats | null;
};

export type NewsAnalyticsBundle = {
  itemStats: LegacyStats | null;
  siteStats: LegacyStats | null;
  pricingRecords: LegacyEntity[];
  recentSiteNews: LegacyEntity[];
};

export type ItemAnalyticsBundle = {
  itemStats: LegacyStats | null;
  brandStats: LegacyStats | null;
  pricingRecords: LegacyEntity[];
  recentBrandNews: LegacyEntity[];
};

export type HomeDashboardData = {
  news: LegacyEntity[];
  items: LegacyEntity[];
  sites: LegacyEntity[];
  brands: LegacyEntity[];
  events: LegacyEntity[];
  newsUpdatedCount: unknown;
  itemUpdatedCount: unknown;
  ratingUpdatedCount: unknown;
  inflationSeries: LegacyEntity[];
};

type SortOption = {
  label: string;
  value: string;
};

type EntityListConfig = {
  title: string;
  singular: string;
  plural: string;
  basePath: string;
  detailBasePath: string;
  pageSize: number;
  defaultSort: string;
  sortOptions: SortOption[];
};

type LegacyListResponse<T> = {
  data: T;
  totalCount?: number;
};

type LegacyEnvelope<T> = {
  data: T;
};

const backendOrigin = (
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN ??
  process.env.BACKEND_ORIGIN ??
  ""
).replace(/\/$/, "");

export const entityListConfig: Record<EntityKind, EntityListConfig> = {
  news: {
    title: "News",
    singular: "news item",
    plural: "news",
    basePath: "/news-list",
    detailBasePath: "/news-detail",
    pageSize: 10,
    defaultSort: "created_at",
    sortOptions: [
      { label: "Newest First", value: "created_at" },
      { label: "Most Popular", value: "popular" },
    ],
  },
  item: {
    title: "Items",
    singular: "item",
    plural: "items",
    basePath: "/item-list",
    detailBasePath: "/item-detail",
    pageSize: 30,
    defaultSort: "",
    sortOptions: [
      { label: "Default", value: "" },
      { label: "Name Ascending", value: "asc" },
    ],
  },
  site: {
    title: "Sites",
    singular: "site",
    plural: "sites",
    basePath: "/site-list",
    detailBasePath: "/site-detail",
    pageSize: 30,
    defaultSort: "",
    sortOptions: [
      { label: "Default", value: "" },
      { label: "Site Name", value: "asc" },
    ],
  },
  brand: {
    title: "Brands",
    singular: "brand",
    plural: "brands",
    basePath: "/brand-list",
    detailBasePath: "/brand-detail",
    pageSize: 30,
    defaultSort: "",
    sortOptions: [
      { label: "Default", value: "" },
      { label: "Ascending", value: "asc" },
    ],
  },
};

function withDefaultHeaders(init?: RequestInit) {
  const headers = new Headers(init?.headers);

  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return {
    ...init,
    headers,
    cache: "no-store" as const,
  };
}

async function fetchFromBackend<T>(path: string, init?: RequestInit) {
  if (!backendOrigin) {
    return null;
  }

  try {
    const response = await fetch(`${backendOrigin}${path}`, withDefaultHeaders(init));

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function unwrapData<T>(payload: T | LegacyEnvelope<T> | null) {
  if (!payload) {
    return null;
  }

  if (typeof payload === "object" && "data" in payload) {
    return payload.data;
  }

  return payload;
}

function readString(entity: LegacyEntity, keys: string[]) {
  for (const key of keys) {
    const value = entity[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readNumber(entity: LegacyEntity, keys: string[]) {
  for (const key of keys) {
    const value = entity[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string") {
      const parsed = Number(value);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

export function hasBackendOrigin() {
  return Boolean(backendOrigin);
}

export function resolveEntityId(entity: LegacyEntity, fallback = "unknown") {
  return (
    readString(entity, ["pkey", "uuid", "id", "slug"]) ??
    fallback
  );
}

export function resolveEntityTitle(entity: LegacyEntity, fallback: string) {
  return readString(entity, ["title", "name", "label"]) ?? fallback;
}

export function resolveEntityDescription(entity: LegacyEntity) {
  return readString(entity, [
    "summary",
    "description",
    "excerpt",
    "content",
    "detail",
    "review",
  ]);
}

export function resolveEntityImages(entity: LegacyEntity | null) {
  if (!entity) {
    return [];
  }

  const directImages = ["image", "logo", "icon", "thumbnail"]
    .map((key) => entity[key])
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());

  const media = entity.media;
  let mediaImages: string[] = [];

  if (Array.isArray(media)) {
    mediaImages = media
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim());
  } else if (typeof media === "string" && media.trim()) {
    try {
      const parsed = JSON.parse(media);

      if (Array.isArray(parsed)) {
        mediaImages = parsed
          .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
          .map((value) => value.trim());
      } else if (typeof parsed === "string" && parsed.trim()) {
        mediaImages = [parsed.trim()];
      } else {
        mediaImages = [media.trim()];
      }
    } catch {
      mediaImages = [media.trim()];
    }
  }

  return [...new Set([...directImages, ...mediaImages])];
}

export function resolveEntityImage(entity: LegacyEntity) {
  return resolveEntityImages(entity)[0] ?? null;
}

export function resolveEntityDate(entity: LegacyEntity) {
  return readString(entity, ["created_at", "updated_at", "published_at", "date"]);
}

export function resolveEntityCount(entity: LegacyEntity) {
  return readNumber(entity, ["count", "ratingCount", "newsCount", "itemCount"]);
}

export function resolveNestedEntity(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

export function formatDateLabel(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export async function getEntityList(kind: EntityKind, page = 1, sortValue?: string) {
  const config = entityListConfig[kind];
  const pageIndex = Math.max(page - 1, 0);
  const sort = sortValue ?? config.defaultSort;

  if (kind === "news") {
    const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
      "/news/list",
      {
        method: "POST",
        body: JSON.stringify({
          offset: pageIndex * config.pageSize,
          num: config.pageSize,
          orderField: sort || config.defaultSort,
          orderBy: "desc",
          getTotalCount: true,
          includeCrawled: false,
        }),
      },
    );

    return {
      items: response?.data ?? [],
      totalCount: response?.totalCount ?? null,
      sort,
    };
  }

  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    `/${kind}/list`,
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * config.pageSize,
        num: config.pageSize,
        orderField: "name",
        orderBy: sort,
        getTotalCount: true,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort,
  };
}

export async function getNewsList(
  page = 1,
  sortValue = entityListConfig.news.defaultSort,
  includeCrawled = false,
) {
  const config = entityListConfig.news;
  const pageIndex = Math.max(page - 1, 0);
  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    "/news/list",
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * config.pageSize,
        num: config.pageSize,
        orderField: sortValue || config.defaultSort,
        orderBy: "desc",
        getTotalCount: true,
        includeCrawled,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort: sortValue,
    includeCrawled,
  };
}

export async function getNewsDetail(id: string, trackView = true) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity>>(
    `/news/detail/${id}${trackView ? "" : "?trackView=false"}`,
  );

  return unwrapData(response);
}

export async function getItemRatingStats(itemId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyStats> | LegacyStats>(
    `/item/stats/${itemId}`,
  );

  return unwrapData(response);
}

export async function getSiteRatingStats(siteId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyStats> | LegacyStats>(
    `/site/compare/${siteId}`,
  );

  return unwrapData(response);
}

export async function getItemAnalytics(itemId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/item/analysis/${itemId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getSiteRecentNews(siteId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/site/recent-news/${siteId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getSiteNewsList(
  siteId: string,
  page = 1,
  sortValue = entityListConfig.news.defaultSort,
  includeCrawled = false,
) {
  const pageIndex = Math.max(page - 1, 0);
  const sort = sortValue || entityListConfig.news.defaultSort;
  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    "/site/news",
    {
      method: "POST",
      body: JSON.stringify({
        id: siteId,
        offset: pageIndex * entityListConfig.news.pageSize,
        num: entityListConfig.news.pageSize,
        orderField: sort,
        orderBy: "desc",
        getTotalCount: true,
        includeCrawled,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort,
    includeCrawled,
  };
}

export async function getSiteCount(siteId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity> | LegacyEntity>(
    `/site/count/${siteId}`,
  );

  return unwrapData(response);
}

export async function getSiteRatingRecords(siteId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/site/news-rating-records/${siteId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getEntityExperiences(entityId: string) {
  const response = await fetchFromBackend<
    LegacyEnvelope<EntityExperienceBundle> | EntityExperienceBundle
  >(`/experience/eid/${entityId}`);
  const data = unwrapData(response);

  if (!data || typeof data !== "object") {
    return { all: [], self: null } satisfies EntityExperienceBundle;
  }

  return {
    all: Array.isArray(data.all) ? data.all : [],
    self: Array.isArray(data.self) ? data.self : null,
  } satisfies EntityExperienceBundle;
}

export async function getBrandRatingStats(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyStats> | LegacyStats>(
    `/brand/compare/${brandId}`,
  );

  return unwrapData(response);
}

export async function getBrandCount(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity> | LegacyEntity>(
    `/brand/count/${brandId}`,
  );

  return unwrapData(response);
}

export async function getBrandFamilies(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/brand/families/${brandId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandLatestItems(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/brand/latest-items/${brandId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandPopularItems(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/brand/popular-items/${brandId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandLatestRatedItems(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/brand/item-rating-records/${brandId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandItems(
  brandId: string,
  page = 1,
  sortValue = "year",
) {
  const pageIndex = Math.max(page - 1, 0);
  const sort = sortValue || "year";
  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    "/brand/items",
    {
      method: "POST",
      body: JSON.stringify({
        id: brandId,
        offset: pageIndex * entityListConfig.item.pageSize,
        num: entityListConfig.item.pageSize,
        orderField: sort,
        orderBy: "desc",
        getTotalCount: true,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort,
  } satisfies BrandItemsListBundle;
}

export async function getFamilyItems(familyId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/family/items/${familyId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandRecentNews(brandId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/brand/recent-items/${brandId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getItemNewsList(
  itemId: string,
  page = 1,
  sortValue = "created_at",
) {
  const pageIndex = Math.max(page - 1, 0);
  const sort = sortValue === "popular" ? "popular" : "created_at";
  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    `/item/news/${itemId}`,
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * 10,
        num: 10,
        orderField: sort,
        orderBy: "desc",
        getTotalCount: true,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort,
  } satisfies ItemNewsListBundle;
}

export async function getItemRecommend(search: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[] | Record<string, unknown>>(
    `/item/recommend/${encodeURIComponent(search)}`,
  );
  const data = unwrapData(response);

  if (Array.isArray(data)) {
    return data;
  }

  if (
    data &&
    typeof data === "object" &&
    "itemSummaries" in data &&
    Array.isArray(data.itemSummaries)
  ) {
    return data.itemSummaries as LegacyEntity[];
  }

  return [];
}

export async function getItemsByIds(ids: string[]) {
  if (!ids.length) {
    return [];
  }

  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    "/item/ids",
    {
      method: "POST",
      body: JSON.stringify({ ids }),
    },
  );

  return unwrapData(response) ?? [];
}

export async function getSiteCategories(siteId: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    `/site/categories/${siteId}`,
  );

  return unwrapData(response) ?? [];
}

export async function getSearchCounts(keyword: string, includeCrawled = false) {
  if (!keyword.trim()) {
    return {
      news: 0,
      items: 0,
      sites: 0,
      brands: 0,
    } satisfies SearchCountsBundle;
  }

  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    "/search/count",
    {
      method: "POST",
      body: JSON.stringify({ name: keyword, includeCrawled }),
    },
  );

  const rows = unwrapData(response) ?? [];

  const readCount = (entityType: string) => {
    const target = rows.find(
      (entry) =>
        typeof entry === "object" &&
        entry &&
        entry.entity_type === entityType,
    );

    if (!target || typeof target !== "object" || !target._count) {
      return 0;
    }

    return typeof target._count === "number"
      ? target._count
      : typeof target._count === "object" && target._count && "entity_type" in target._count
        ? readNumber(target._count as LegacyEntity, ["entity_type"]) ?? 0
        : 0;
  };

  return {
    news: readCount("n"),
    items: readCount("i"),
    sites: readCount("s"),
    brands: readCount("b"),
  } satisfies SearchCountsBundle;
}

async function fetchSearchResults(
  path: string,
  keyword: string,
  page: number,
  pageSize: number,
  extraBody?: Record<string, unknown>,
) {
  const pageIndex = Math.max(page - 1, 0);
  const response = await fetchFromBackend<LegacyListResponse<LegacyEntity[]>>(
    path,
    {
      method: "POST",
      body: JSON.stringify({
        name: keyword,
        offset: pageIndex * pageSize,
        num: pageSize,
        getTotalCount: true,
        ...extraBody,
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    page,
  } satisfies SearchResultsBundle;
}

export async function getSearchNewsResults(
  keyword: string,
  page = 1,
  sort = "",
  includeCrawled = false,
) {
  return fetchSearchResults("/search/news", keyword, page, entityListConfig.news.pageSize, {
    ...(sort ? { orderField: sort, orderBy: "desc" } : {}),
    includeCrawled,
  });
}

export async function getSearchItemResults(keyword: string, page = 1) {
  return fetchSearchResults("/search/item", keyword, page, entityListConfig.item.pageSize);
}

export async function getSearchSiteResults(keyword: string, page = 1) {
  return fetchSearchResults("/search/site", keyword, page, entityListConfig.site.pageSize);
}

export async function getSearchBrandResults(keyword: string, page = 1) {
  return fetchSearchResults("/search/brand", keyword, page, entityListConfig.brand.pageSize);
}

export async function getEventsByRange(start: string, end: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    "/event/list/range",
    {
      method: "POST",
      body: JSON.stringify({ start, end }),
    },
  );

  return unwrapData(response) ?? [];
}

export async function getEventDetail(id: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity> | LegacyEntity>(
    `/event/detail/${id}`,
  );

  return unwrapData(response);
}

export async function getUserDetail(id: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity> | LegacyEntity>(
    `/user/detail/${id}`,
  );

  return unwrapData(response);
}

export async function getUserStats(id: string) {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyStats> | LegacyStats>(
    `/user/stats/${id}`,
  );

  return unwrapData(response);
}

export async function getUserProfileBundle(id: string): Promise<UserProfileBundle> {
  const [user, stats] = await Promise.all([getUserDetail(id), getUserStats(id)]);

  return {
    user,
    stats,
  };
}

export async function getPopularEntities(kind: EntityKind) {
  const response = await fetchFromBackend<LegacyEntity[] | LegacyEnvelope<LegacyEntity[]>>(
    `/${kind}/popular`,
  );
  const items = unwrapData(response) ?? [];

  if (kind === "news") {
    return [...items].sort(
      (left, right) =>
        (resolveEntityCount(right) ?? 0) - (resolveEntityCount(left) ?? 0),
    );
  }

  return items;
}

export async function getEntityDetail(kind: EntityKind, id: string, trackView = true) {
  const response = await fetchFromBackend<LegacyEntity | LegacyEnvelope<LegacyEntity>>(
    `/${kind}/detail/${id}${trackView ? "" : "?trackView=false"}`,
  );

  return unwrapData(response);
}

export async function getHomeCollections() {
  const [news, items, sites, brands] = await Promise.all([
    getPopularEntities("news"),
    getPopularEntities("item"),
    getPopularEntities("site"),
    getPopularEntities("brand"),
  ]);

  return { news, items, sites, brands };
}

export async function getUpdatedCount(kind: "news" | "item" | "rating") {
  const response = await fetchFromBackend<LegacyEnvelope<unknown> | unknown>(
    `/${kind}/updated-count`,
  );

  return unwrapData(response);
}

export async function getInflationSeries() {
  const response = await fetchFromBackend<LegacyEnvelope<LegacyEntity[]> | LegacyEntity[]>(
    "/foreign-info/get-cpi/every",
  );

  return unwrapData(response) ?? [];
}

export async function getHomeDashboardData(): Promise<HomeDashboardData> {
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 14);
  const end = new Date(today);
  end.setDate(end.getDate() + 14);

  const [collections, events, newsUpdatedCount, itemUpdatedCount, ratingUpdatedCount, inflationSeries] =
    await Promise.all([
      getHomeCollections(),
      getEventsByRange(start.toISOString(), end.toISOString()),
      getUpdatedCount("news"),
      getUpdatedCount("item"),
      getUpdatedCount("rating"),
      getInflationSeries(),
    ]);

  return {
    ...collections,
    events,
    newsUpdatedCount,
    itemUpdatedCount,
    ratingUpdatedCount,
    inflationSeries,
  };
}

export async function getNewsAnalyticsBundle(
  entity: LegacyEntity | null,
): Promise<NewsAnalyticsBundle> {
  const item = resolveNestedEntity(entity, "Item");
  const site = resolveNestedEntity(entity, "Site");
  const itemId = item ? resolveEntityId(item, "") : "";
  const siteId = site ? resolveEntityId(site, "") : "";

  const [itemStats, siteStats, pricingRecords, recentSiteNews] = await Promise.all([
    itemId ? getItemRatingStats(itemId) : Promise.resolve(null),
    siteId ? getSiteRatingStats(siteId) : Promise.resolve(null),
    itemId ? getItemAnalytics(itemId) : Promise.resolve([]),
    siteId ? getSiteRecentNews(siteId) : Promise.resolve([]),
  ]);

  return {
    itemStats,
    siteStats,
    pricingRecords,
    recentSiteNews,
  };
}

export async function getItemAnalyticsBundle(
  entity: LegacyEntity | null,
): Promise<ItemAnalyticsBundle> {
  const brand = resolveNestedEntity(entity, "Brand");
  const itemId = entity ? resolveEntityId(entity, "") : "";
  const brandId = brand ? resolveEntityId(brand, "") : "";

  const [itemStats, brandStats, pricingRecords, recentBrandNews] = await Promise.all([
    itemId ? getItemRatingStats(itemId) : Promise.resolve(null),
    brandId ? getBrandRatingStats(brandId) : Promise.resolve(null),
    itemId ? getItemAnalytics(itemId) : Promise.resolve([]),
    brandId ? getBrandRecentNews(brandId) : Promise.resolve([]),
  ]);

  return {
    itemStats,
    brandStats,
    pricingRecords,
    recentBrandNews,
  };
}
