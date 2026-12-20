import {
  formatPrice,
  readAggregateCount,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import {
  EntityRecord,
  formatDateLabel,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";

export function readNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

export function parseResourceLinks(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return [] as Array<{ title: string; link: string }>;
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => {
        if (
          typeof item !== "object" ||
          item === null ||
          !("title" in item) ||
          typeof item.title !== "string" ||
          !("link" in item)
        ) {
          return null;
        }
        const safeLink = toSafeHttpUrl(item.link);
        if (!safeLink) {
          return null;
        }
        return {
          title: item.title,
          link: safeLink,
        };
      })
      .filter((item): item is { title: string; link: string } => Boolean(item));
  } catch {
    return [];
  }
}

export function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function readItemSocialSummary(entity: EntityRecord | null) {
  const social =
    entity && typeof entity.social === "object" && entity.social
      ? (entity.social as EntityRecord)
      : null;
  const views =
    social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const rating =
    social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg
      ? readNumber((social.ratings._avg as { rating?: unknown }).rating)
      : null;
  const commentCount = readNumber(social?.commentcount) ?? 0;
  const ratingsRecord =
    social && typeof social.ratings === "object" && social.ratings
      ? (social.ratings as EntityRecord)
      : null;
  const reviewCount = readAggregateCount(ratingsRecord) ?? (readNumber(social?.reviewcount) ?? 0);

  return {
    views,
    rating,
    commentCount,
    discussionCount: commentCount,
    reviewCount,
    watchers: readNumber(social?.watchings) ?? 0,
    likes: readNumber(social?.likecount) ?? 0,
  };
}

export function buildItemHeroStats(entity: EntityRecord | null) {
  const { views, rating, commentCount, reviewCount, watchers, likes } =
    readItemSocialSummary(entity);

  return [
    {
      label: "watching",
      value: watchers.toLocaleString(),
      kind: "watching" as const,
    },
    {
      label: "rating",
      value: rating !== null ? (rating / 2).toFixed(2) : "N/A",
      kind: "rating" as const,
      count: reviewCount,
    },
    {
      label: "likes",
      value: likes.toLocaleString(),
      kind: "likes" as const,
    },
    {
      label: "comments",
      value: commentCount.toLocaleString(),
      kind: "comments" as const,
    },
    {
      label: "views",
      value: (views ?? 0).toLocaleString(),
      kind: "views" as const,
    },
  ];
}

export function resolveItemActiveTab(
  currentView: "overview" | "discussion" | "analytics" | "news" | "resources",
): "discussion" | "analytics" | "news" | "resources" {
  return currentView === "analytics"
    ? "analytics"
    : currentView === "news"
      ? "news"
      : currentView === "resources"
        ? "resources"
        : "discussion";
}

export function buildLatestItemNewsSummary(entity: EntityRecord | null) {
  const relatedNews =
    entity && Array.isArray(entity.News)
      ? entity.News.filter(
          (entry): entry is EntityRecord => typeof entry === "object" && entry !== null,
        )
      : [];
  const latestNews = relatedNews[0] ?? null;
  const latestNewsId = latestNews ? resolveEntityId(latestNews, "") : "";
  const latestNewsPrice =
    latestNews &&
    typeof latestNews.price === "number" &&
    typeof latestNews.shipping === "number"
      ? formatPrice(
          latestNews.price +
            latestNews.shipping -
            (typeof latestNews.incentive_amount === "number"
              ? latestNews.incentive_amount
              : 0),
        )
      : null;
  const latestNewsUpdated =
    latestNews && typeof latestNews.updated_at === "string"
      ? formatDateLabel(latestNews.updated_at)
      : null;

  return {
    latestNews,
    latestNewsId,
    latestNewsPrice,
    latestNewsUpdated,
  };
}
