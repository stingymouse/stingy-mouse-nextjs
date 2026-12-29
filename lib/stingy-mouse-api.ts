export type EntityKind = "news" | "item" | "site" | "brand";
export type EntityRecord = Record<string, unknown>;
export type StatsRecord = Record<string, unknown>;
export type EntityExperienceBundle = {
  all: EntityRecord[];
  self: EntityRecord[] | null;
};
export type SiteNewsListBundle = {
  items: EntityRecord[];
  totalCount: number | null;
  sort: string;
  includeCrawled: boolean;
};
export type ItemNewsListBundle = {
  items: EntityRecord[];
  totalCount: number | null;
  sort: string;
  includeCrawled: boolean;
};
export type BrandItemsListBundle = {
  items: EntityRecord[];
  totalCount: number | null;
  sort: string;
};
export type SearchCountsBundle = {
  news: number;
  items: number;
  sites: number;
  brands: number;
  events: number;
};
export type SearchResultsBundle = {
  items: EntityRecord[];
  totalCount: number | null;
  page: number;
};
export type SearchAutocompleteGroup = {
  items: EntityRecord[];
  totalCount: number;
};
export type SearchAutocompleteBundle = {
  brands: SearchAutocompleteGroup;
  news: SearchAutocompleteGroup;
  items: SearchAutocompleteGroup;
  sites: SearchAutocompleteGroup;
  events: SearchAutocompleteGroup;
};
export const SEARCH_EVENT_PAGE_SIZE = 30;
export type SiteCategoriesBundle = {
  categories: EntityRecord[];
  selectedCategory: EntityRecord | null;
  selectedItems: EntityRecord[];
};

export type UserProfileBundle = {
  user: EntityRecord | null;
  stats: StatsRecord | null;
};

export type NewsAnalyticsBundle = {
  itemStats: StatsRecord | null;
  siteStats: StatsRecord | null;
  pricingRecords: EntityRecord[];
};

export type ItemAnalyticsBundle = {
  itemStats: StatsRecord | null;
  brandStats: StatsRecord | null;
  pricingRecords: EntityRecord[];
};

export type HomeDashboardData = {
  news: EntityRecord[];
  items: EntityRecord[];
  sites: EntityRecord[];
  brands: EntityRecord[];
  events: EntityRecord[];
  newsUpdatedCount: unknown;
  itemUpdatedCount: unknown;
  ratingUpdatedCount: unknown;
  inflationSeries: EntityRecord[];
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

type ListResponse<T> = {
  data: T;
  totalCount?: number;
};

type ApiEnvelope<T> = {
  data: T;
};

function readRecordNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function normalizeNewsDetailRecord(entity: EntityRecord | null) {
  if (!entity) {
    return entity;
  }

  const social =
    typeof entity.social === "object" && entity.social
      ? (entity.social as EntityRecord)
      : null;

  if (!social) {
    return entity;
  }

  const commentCount = readRecordNumber(social.commentcount);
  const reviewCount = readRecordNumber(social.reviewcount);

  if (commentCount === null || reviewCount === null || commentCount < reviewCount) {
    return entity;
  }

  return {
    ...entity,
    social: {
      ...social,
      commentcount: commentCount - reviewCount,
    },
  };
}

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
    pageSize: 60,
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
    pageSize: 50,
    defaultSort: "popular",
    sortOptions: [
      { label: "Most Popular", value: "popular" },
      { label: "Name Ascending", value: "asc" },
    ],
  },
  site: {
    title: "Sites",
    singular: "site",
    plural: "sites",
    basePath: "/site-list",
    detailBasePath: "/site-detail",
    pageSize: 50,
    defaultSort: "popular",
    sortOptions: [
      { label: "Most Popular", value: "popular" },
      { label: "Site Name", value: "asc" },
    ],
  },
  brand: {
    title: "Brands",
    singular: "brand",
    plural: "brands",
    basePath: "/brand-list",
    detailBasePath: "/brand-detail",
    pageSize: 50,
    defaultSort: "popular",
    sortOptions: [
      { label: "Most Popular", value: "popular" },
      { label: "Name Ascending", value: "asc" },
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

async function fetchFromBackendStrict<T>(path: string, init?: RequestInit) {
  if (!backendOrigin) {
    return null;
  }

  const response = await fetch(`${backendOrigin}${path}`, withDefaultHeaders(init));

  if (response.status === 400 || response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`StingyMouse backend responded with ${response.status} for ${path}`);
  }

  return (await response.json()) as T;
}

function unwrapData<T>(payload: T | ApiEnvelope<T> | null) {
  if (!payload) {
    return null;
  }

  if (typeof payload === "object" && "data" in payload) {
    return payload.data;
  }

  return payload;
}

function readString(entity: EntityRecord, keys: string[]) {
  for (const key of keys) {
    const value = entity[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readNumber(entity: EntityRecord, keys: string[]) {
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

export function resolveEntityId(entity: EntityRecord, fallback = "unknown") {
  return (
    readString(entity, ["pkey", "uuid", "id", "slug"]) ??
    fallback
  );
}

export function resolveEntityTitle(entity: EntityRecord, fallback: string) {
  return readString(entity, ["title", "name", "label"]) ?? fallback;
}

function normalizeKeywordCandidate(value: string | null) {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\.[a-z]{2,}(?:\.[a-z]{2,})?$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  return normalized || null;
}

export function buildEntityKeywordCandidates(entity: EntityRecord | null) {
  if (!entity) {
    return [];
  }

  const urlValue = readString(entity, ["url", "website", "domain"]);
  const candidates = [
    normalizeKeywordCandidate(resolveEntityTitle(entity, "")),
    normalizeKeywordCandidate(readString(entity, ["wiki_query_title"])),
    normalizeKeywordCandidate(readString(entity, ["crunchbase_query_title"])),
    normalizeKeywordCandidate(urlValue),
  ].filter((value): value is string => Boolean(value));

  return [...new Set(candidates)];
}

export function resolveEntityDescription(entity: EntityRecord) {
  return readString(entity, [
    "summary",
    "description",
    "excerpt",
    "content",
    "detail",
    "review",
  ]);
}

export function resolveEntityImages(entity: EntityRecord | null) {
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

export function resolveEntityImage(entity: EntityRecord) {
  return resolveEntityImages(entity)[0] ?? null;
}

export function resolveEntityDate(entity: EntityRecord) {
  return readString(entity, ["created_at", "updated_at", "published_at", "date"]);
}

export function resolveEntityCount(entity: EntityRecord) {
  return readNumber(entity, ["count", "ratingCount", "newsCount", "itemCount"]);
}

export function resolveNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

export function resolveItemBrandEntity(entity: EntityRecord | null) {
  const directBrand = resolveNestedEntity(entity, "Brand");
  if (directBrand) {
    return directBrand;
  }

  const family = resolveNestedEntity(entity, "Item_family");
  return resolveNestedEntity(family, "Brand");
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
    timeZone: "UTC",
  }).format(date);
}

function resolveCatalogSort(
  sortValue: string | undefined,
  defaultSort: string,
): { sort: string; orderField: string; orderBy: string } {
  const sort = sortValue?.trim() || defaultSort;
  if (sort === "popular") {
    return { sort, orderField: "popular", orderBy: "desc" };
  }
  if (sort === "asc" || sort === "desc") {
    return { sort, orderField: "name", orderBy: sort };
  }
  if (sort) {
    return { sort, orderField: sort, orderBy: "desc" };
  }
  return { sort: "", orderField: "name", orderBy: "" };
}

export async function getEntityList(kind: EntityKind, page = 1, sortValue?: string) {
  const config = entityListConfig[kind];
  const pageIndex = Math.max(page - 1, 0);

  if (kind === "news") {
    const sort = sortValue ?? config.defaultSort;
    const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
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

  const { sort, orderField, orderBy } = resolveCatalogSort(
    sortValue,
    config.defaultSort,
  );
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
    `/${kind}/list`,
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * config.pageSize,
        num: config.pageSize,
        orderField,
        orderBy,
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

export type NewsPostTypeFilter = "all" | "news" | "discussion";

export async function getNewsList(
  page = 1,
  sortValue = entityListConfig.news.defaultSort,
  includeCrawled = false,
  postType: NewsPostTypeFilter = "all",
) {
  const config = entityListConfig.news;
  const pageIndex = Math.max(page - 1, 0);
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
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
        ...(postType !== "all" ? { postType } : {}),
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort: sortValue,
    includeCrawled,
    postType,
  };
}

export async function getItemList(
  page = 1,
  sortValue = entityListConfig.item.defaultSort,
  brandId?: string,
) {
  const config = entityListConfig.item;
  const pageIndex = Math.max(page - 1, 0);
  const { sort, orderField, orderBy } = resolveCatalogSort(
    sortValue,
    config.defaultSort,
  );
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
    "/item/list",
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * config.pageSize,
        num: config.pageSize,
        orderField,
        orderBy,
        getTotalCount: true,
        ...(brandId ? { brand_id: brandId } : {}),
      }),
    },
  );

  return {
    items: response?.data ?? [],
    totalCount: response?.totalCount ?? null,
    sort,
  };
}

export async function getNewsDetail(id: string, trackView = true) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord>>(
    `/news/detail/${encodeURIComponent(id)}${trackView ? "" : "?trackView=false"}`,
  );

  return normalizeNewsDetailRecord(unwrapData(response));
}

export async function getItemRatingStats(itemId: string) {
  const response = await fetchFromBackend<ApiEnvelope<StatsRecord> | StatsRecord>(
    `/item/stats/${encodeURIComponent(itemId)}`,
  );

  return unwrapData(response);
}

export async function getSiteRatingStats(siteId: string) {
  const response = await fetchFromBackend<ApiEnvelope<StatsRecord> | StatsRecord>(
    `/site/compare/${encodeURIComponent(siteId)}`,
  );

  return unwrapData(response);
}

export async function getItemAnalytics(itemId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/item/analysis/${encodeURIComponent(itemId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getSiteRecentNews(siteId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/site/recent-news/${encodeURIComponent(siteId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getSitePopularNews(siteId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/site/popular-news/${encodeURIComponent(siteId)}`,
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
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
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
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord> | EntityRecord>(
    `/site/count/${encodeURIComponent(siteId)}`,
  );

  return unwrapData(response);
}

export async function getSiteRatingRecords(siteId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/site/news-rating-records/${encodeURIComponent(siteId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getRatingScoreGroup(entityId: string) {
  const response = await fetchFromBackend<ApiEnvelope<StatsRecord> | StatsRecord>(
    `/rating/scoregroup/${encodeURIComponent(entityId)}`,
  );

  return unwrapData(response);
}

export async function getEntityExperiences(entityId: string) {
  const response = await fetchFromBackend<
    ApiEnvelope<EntityExperienceBundle> | EntityExperienceBundle
  >(`/experience/eid/${encodeURIComponent(entityId)}`);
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
  const response = await fetchFromBackend<ApiEnvelope<StatsRecord> | StatsRecord>(
    `/brand/compare/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response);
}

export async function getBrandCount(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord> | EntityRecord>(
    `/brand/count/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response);
}

export async function getBrandFamilies(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/brand/families/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandLatestItems(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/brand/latest-items/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandPopularItems(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/brand/popular-items/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandLatestRatedItems(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/brand/item-rating-records/${encodeURIComponent(brandId)}`,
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
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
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
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/family/items/${encodeURIComponent(familyId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getFamilyBranchItems(familyId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/family/branch-items/${encodeURIComponent(familyId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getBrandRecentNews(brandId: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/brand/recent-items/${encodeURIComponent(brandId)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getKeywordTrend(keyword: string) {
  return fetchFromBackend<EntityRecord>(
    `/trend?keyword=${encodeURIComponent(keyword)}`,
  );
}

export async function getKeywordTrendByCandidates(keywords: string[]) {
  if (!keywords.length) {
    return null;
  }

  return fetchFromBackend<EntityRecord>("/trend/candidates", {
    method: "POST",
    body: JSON.stringify({
      keywords,
    }),
  });
}

export async function getKeywordNews(keyword: string) {
  return fetchFromBackend<EntityRecord>(
    `/news?keyword=${encodeURIComponent(keyword)}`,
  );
}

export async function getKeywordNewsByCandidates(keywords: string[]) {
  if (!keywords.length) {
    return null;
  }

  return fetchFromBackend<EntityRecord>("/news/candidates", {
    method: "POST",
    body: JSON.stringify({
      keywords,
    }),
  });
}

export async function getItemNewsList(
  itemId: string,
  page = 1,
  sortValue = "created_at",
  includeCrawled = false,
) {
  const pageIndex = Math.max(page - 1, 0);
  const sort = sortValue === "popular" ? "popular" : "created_at";
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
    `/item/news/${encodeURIComponent(itemId)}`,
    {
      method: "POST",
      body: JSON.stringify({
        offset: pageIndex * 10,
        num: 10,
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
  } satisfies ItemNewsListBundle;
}

export async function getItemRecommend(search: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[] | Record<string, unknown>>(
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
    return data.itemSummaries as EntityRecord[];
  }

  return [];
}

export async function getItemsByIds(ids: string[]) {
  if (!ids.length) {
    return [];
  }

  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    "/item/ids",
    {
      method: "POST",
      body: JSON.stringify({ ids }),
    },
  );

  return unwrapData(response) ?? [];
}

export async function getSiteCategories(siteId: string) {
  const trimmed = siteId.trim();
  if (!trimmed) {
    return [];
  }

  const response = await fetchFromBackend<
    ApiEnvelope<EntityRecord[]> | EntityRecord[]
  >(`/site/categories/${encodeURIComponent(trimmed)}`);

  return unwrapData(response) ?? [];
}

export async function getFamilies() {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    "/family",
  );

  return unwrapData(response) ?? [];
}

export async function getTaxonomyCategories(siteId?: string) {
  const query = siteId ? `?site=${encodeURIComponent(siteId)}` : "";
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/category${query}`,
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
      events: 0,
    } satisfies SearchCountsBundle;
  }

  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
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
        ? readNumber(target._count as EntityRecord, ["entity_type"]) ?? 0
        : 0;
  };

  return {
    news: readCount("n"),
    items: readCount("i"),
    sites: readCount("s"),
    brands: readCount("b"),
    events: readCount("e"),
  } satisfies SearchCountsBundle;
}

function readAutocompleteGroup(
  payload: Record<string, unknown> | null,
  keys: string[],
) {
  const fallback = {
    items: [],
    totalCount: 0,
  } satisfies SearchAutocompleteGroup;

  if (!payload) {
    return fallback;
  }

  const rawGroup = keys
    .map((key) => payload[key])
    .find((value) => typeof value === "object" && value) as Record<string, unknown> | undefined;

  if (!rawGroup) {
    return fallback;
  }

  const rawItems = rawGroup.data;
  const items = Array.isArray(rawItems)
    ? rawItems.filter((value): value is EntityRecord => typeof value === "object" && value !== null)
    : [];

  return {
    items,
    totalCount: readNumber(rawGroup, ["totalCount"]) ?? items.length,
  } satisfies SearchAutocompleteGroup;
}

export async function getSearchAutocomplete(keyword: string, includeCrawled = false) {
  if (!keyword.trim()) {
    return {
      brands: { items: [], totalCount: 0 },
      news: { items: [], totalCount: 0 },
      items: { items: [], totalCount: 0 },
      sites: { items: [], totalCount: 0 },
      events: { items: [], totalCount: 0 },
    } satisfies SearchAutocompleteBundle;
  }

  const response = await fetchFromBackend<ApiEnvelope<Record<string, unknown>> | Record<string, unknown>>(
    "/search/name",
    {
      method: "POST",
      body: JSON.stringify({ name: keyword, includeCrawled }),
    },
  );

  const data = unwrapData(response);
  const payload =
    data && typeof data === "object" ? (data as Record<string, unknown>) : null;

  return {
    brands: readAutocompleteGroup(payload, ["brand", "brands"]),
    news: readAutocompleteGroup(payload, ["news"]),
    items: readAutocompleteGroup(payload, ["item", "items"]),
    sites: readAutocompleteGroup(payload, ["site", "sites"]),
    events: readAutocompleteGroup(payload, ["event", "events"]),
  } satisfies SearchAutocompleteBundle;
}

async function fetchSearchResults(
  path: string,
  keyword: string,
  page: number,
  pageSize: number,
  extraBody?: Record<string, unknown>,
) {
  const pageIndex = Math.max(page - 1, 0);
  const response = await fetchFromBackend<ListResponse<EntityRecord[]>>(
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
  pageSize = entityListConfig.news.pageSize,
) {
  return fetchSearchResults("/search/news", keyword, page, pageSize, {
    ...(sort ? { orderField: sort, orderBy: "desc" } : {}),
    includeCrawled,
  });
}

export async function getSearchItemResults(
  keyword: string,
  page = 1,
  pageSize = entityListConfig.item.pageSize,
) {
  return fetchSearchResults("/search/item", keyword, page, pageSize);
}

export async function getSearchSiteResults(
  keyword: string,
  page = 1,
  pageSize = entityListConfig.site.pageSize,
  sort = "",
) {
  const sortParams = sort ? resolveCatalogSort(sort, "") : null;
  return fetchSearchResults("/search/site", keyword, page, pageSize, {
    ...(sortParams
      ? { orderField: sortParams.orderField, orderBy: sortParams.orderBy }
      : {}),
  });
}

export async function getSearchBrandResults(
  keyword: string,
  page = 1,
  pageSize = entityListConfig.brand.pageSize,
  sort = "",
) {
  const sortParams = sort ? resolveCatalogSort(sort, "") : null;
  return fetchSearchResults("/search/brand", keyword, page, pageSize, {
    ...(sortParams
      ? { orderField: sortParams.orderField, orderBy: sortParams.orderBy }
      : {}),
  });
}

export async function getSearchEventResults(
  keyword: string,
  page = 1,
  pageSize = SEARCH_EVENT_PAGE_SIZE,
) {
  return fetchSearchResults("/search/event", keyword, page, pageSize);
}

export async function getEventsByRange(start: string, end: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    "/event/list/range",
    {
      method: "POST",
      body: JSON.stringify({ start, end }),
    },
  );

  return unwrapData(response) ?? [];
}

export async function getEventsByYear(year: number | string) {
  const normalizedYear = String(year).trim();
  if (!/^\d{4}$/.test(normalizedYear)) {
    return [];
  }

  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
    `/event/list/year/${encodeURIComponent(normalizedYear)}`,
  );

  return unwrapData(response) ?? [];
}

export async function getEventDetail(id: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord> | EntityRecord>(
    `/event/detail/${encodeURIComponent(id)}`,
  );

  return unwrapData(response);
}

export async function getUserDetail(id: string) {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord> | EntityRecord>(
    `/user/detail/${encodeURIComponent(id)}`,
  );

  return unwrapData(response);
}

export async function getUserDetailOrThrow(id: string) {
  const response = await fetchFromBackendStrict<ApiEnvelope<EntityRecord> | EntityRecord>(
    `/user/detail/${encodeURIComponent(id)}`,
  );

  return unwrapData(response);
}

export async function getUserStats(id: string) {
  const response = await fetchFromBackend<ApiEnvelope<StatsRecord> | StatsRecord>(
    `/user/stats/${encodeURIComponent(id)}`,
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
  const response = await fetchFromBackend<EntityRecord[] | ApiEnvelope<EntityRecord[]>>(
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
  const response = await fetchFromBackend<EntityRecord | ApiEnvelope<EntityRecord>>(
    `/${kind}/detail/${encodeURIComponent(id)}${trackView ? "" : "?trackView=false"}`,
  );

  return unwrapData(response);
}

export async function getHomeCollections() {
  const [popularNews, items, sites, brands] = await Promise.all([
    getPopularEntities("news"),
    getPopularEntities("item"),
    getPopularEntities("site"),
    getPopularEntities("brand"),
  ]);

  const news =
    popularNews.length > 0
      ? popularNews
      : (await getNewsList(1, "created_at", false)).items;

  return { news, items, sites, brands };
}

export async function getUpdatedCount(kind: "news" | "item" | "rating") {
  const response = await fetchFromBackend<ApiEnvelope<unknown> | unknown>(
    `/${kind}/updated-count`,
  );

  return unwrapData(response);
}

export async function getInflationSeries() {
  const response = await fetchFromBackend<ApiEnvelope<EntityRecord[]> | EntityRecord[]>(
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
  entity: EntityRecord | null,
): Promise<NewsAnalyticsBundle> {
  const item = resolveNestedEntity(entity, "Item");
  const site = resolveNestedEntity(entity, "Site");
  const itemId = item ? resolveEntityId(item, "") : "";
  const siteId = site ? resolveEntityId(site, "") : "";

  const [itemStats, siteStats, pricingRecords] = await Promise.all([
    itemId ? getItemRatingStats(itemId) : Promise.resolve(null),
    siteId ? getSiteRatingStats(siteId) : Promise.resolve(null),
    itemId ? getItemAnalytics(itemId) : Promise.resolve([]),
  ]);

  return {
    itemStats,
    siteStats,
    pricingRecords,
  };
}

export async function getItemAnalyticsBundle(
  entity: EntityRecord | null,
  itemIdFallback = "",
): Promise<ItemAnalyticsBundle> {
  const brand = resolveItemBrandEntity(entity);
  const itemId = entity ? resolveEntityId(entity, itemIdFallback) : itemIdFallback;
  const brandId = brand ? resolveEntityId(brand, "") : "";

  const [itemStats, brandStats, initialPricingRecords] = await Promise.all([
    itemId ? getItemRatingStats(itemId) : Promise.resolve(null),
    brandId ? getBrandRatingStats(brandId) : Promise.resolve(null),
    itemId ? getItemAnalytics(itemId) : Promise.resolve([]),
  ]);

  const pricingRecords =
    initialPricingRecords.length === 0 &&
    itemIdFallback &&
    itemIdFallback !== itemId
      ? await getItemAnalytics(itemIdFallback)
      : initialPricingRecords;

  return {
    itemStats,
    brandStats,
    pricingRecords,
  };
}
