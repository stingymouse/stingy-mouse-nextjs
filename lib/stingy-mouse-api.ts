export type EntityKind = "news" | "item" | "site" | "brand";
export type LegacyEntity = Record<string, unknown>;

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
      { label: "Recency", value: "created_at" },
      { label: "Popularity", value: "popular" },
    ],
  },
  item: {
    title: "Items",
    singular: "item",
    plural: "items",
    basePath: "/item-list",
    detailBasePath: "/item-detail",
    pageSize: 36,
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
    pageSize: 36,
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
    pageSize: 36,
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

export function resolveEntityImage(entity: LegacyEntity) {
  const directImage = readString(entity, ["image", "logo", "icon", "thumbnail"]);

  if (directImage) {
    return directImage;
  }

  const media = entity.media;
  if (Array.isArray(media)) {
    const firstImage = media.find(
      (value): value is string => typeof value === "string" && value.trim().length > 0,
    );

    if (firstImage) {
      return firstImage;
    }
  }

  return null;
}

export function resolveEntityDate(entity: LegacyEntity) {
  return readString(entity, ["created_at", "updated_at", "published_at", "date"]);
}

export function resolveEntityCount(entity: LegacyEntity) {
  return readNumber(entity, ["count", "ratingCount", "newsCount", "itemCount"]);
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

export async function getEntityDetail(kind: EntityKind, id: string) {
  const response = await fetchFromBackend<LegacyEntity | LegacyEnvelope<LegacyEntity>>(
    `/${kind}/detail/${id}`,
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
