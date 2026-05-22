import { EntityRecord } from "@/lib/stingy-mouse-api";

export function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

export function readNewsAverageRating(entity: EntityRecord) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_avg" in entity.rating &&
    typeof entity.rating._avg === "object" &&
    entity.rating._avg &&
    "rating" in entity.rating._avg &&
    typeof entity.rating._avg.rating === "number"
  ) {
    return entity.rating._avg.rating / 2;
  }

  return null;
}

export function readNewsRatingCount(entity: EntityRecord) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_count" in entity.rating &&
    typeof entity.rating._count === "number"
  ) {
    return entity.rating._count;
  }

  return null;
}

export function buildNewsPath(
  entityId: string,
  page: number,
  sort: string,
  includeCrawled: boolean,
) {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort && sort !== "created_at") {
    params.set("sort", sort);
  }
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  return `/site-detail/${encodeURIComponent(entityId)}${query ? `?${query}` : ""}`;
}

export function buildSiteNewsPagination(
  entityId: string,
  currentNewsPage: number,
  sort: string,
  includeCrawled: boolean,
  totalCount: number | null,
  itemCount: number,
  pageSize = 10,
) {
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildNewsPath(entityId, currentNewsPage - 1, sort, includeCrawled)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null
      : itemCount === pageSize
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null;

  return {
    totalPages,
    previousHref,
    nextHref,
  };
}
