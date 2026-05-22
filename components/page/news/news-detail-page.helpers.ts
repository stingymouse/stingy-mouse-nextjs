import {
  readAggregateCount,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import { EntityRecord } from "@/lib/stingy-mouse-api";

export function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

export function readBuyingConditions(entity: EntityRecord | null) {
  if (!entity || !Array.isArray(entity.buying_condition)) {
    return [];
  }

  return entity.buying_condition.filter(
    (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
  );
}

export function readNewsSocialMetrics(entity: EntityRecord | null) {
  const social =
    entity &&
    typeof entity.social === "object" &&
    entity.social
      ? entity.social
      : null;
  const viewCount =
    social &&
    "views" in social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const commentCount =
    social && "commentcount" in social && typeof social.commentcount === "number"
      ? social.commentcount
      : 0;
  const likeCount =
    social && "likecount" in social ? readNumber(social.likecount) ?? 0 : 0;
  const watchings =
    social && "watchings" in social ? readNumber(social.watchings) ?? 0 : 0;
  const avgRating =
    social &&
    "ratings" in social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg &&
    typeof social.ratings._avg.rating === "number"
      ? social.ratings._avg.rating / 2
      : null;
  const ratingsRecord =
    social &&
    "ratings" in social &&
    typeof social.ratings === "object" &&
    social.ratings
      ? (social.ratings as EntityRecord)
      : null;
  const reviewCount =
    readAggregateCount(ratingsRecord) ??
    (social && "reviewcount" in social
      ? readNumber((social as { reviewcount?: unknown }).reviewcount)
      : null) ??
    0;

  return {
    viewCount,
    commentCount,
    likeCount,
    watchings,
    avgRating,
    reviewCount,
  };
}
