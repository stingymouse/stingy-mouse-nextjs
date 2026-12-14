import regression from "regression";

import { newsDetailEn } from "@/i18n/en/news-detail";
import type { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { EntityRecord, NewsAnalyticsBundle, resolveEntityTitle } from "@/lib/stingy-mouse-api";

export type NewsAnalyticsGuidance = {
  title: string;
  description: string;
};

export type PricingHistoryEntry = {
  record: EntityRecord;
  date: string;
  siteLabel: string;
  value: number;
};

export type RecentNewsPoint = {
  label: string;
  value: number;
  entity: EntityRecord;
};

export function getNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

export function resolveEntityTitleOrFallback(
  entity: EntityRecord | null,
  fallback: string,
) {
  return entity ? resolveEntityTitle(entity, fallback) : fallback;
}

export function readAverageRating(stats: Record<string, unknown> | null) {
  const root =
    stats && typeof stats.site_avg_rating === "object" && stats.site_avg_rating
      ? (stats.site_avg_rating as Record<string, unknown>)
      : stats;
  const objective =
    root && typeof root.objective === "object" && root.objective
      ? (root.objective as Record<string, unknown>)
      : root;
  const average =
    objective && typeof objective._avg === "object" && objective._avg
      ? (objective._avg as Record<string, unknown>)
      : null;
  return average && typeof average.rating === "number"
    ? average.rating / 2
    : null;
}

export function readRatingCount(stats: Record<string, unknown> | null) {
  const root =
    stats && typeof stats.site_avg_rating === "object" && stats.site_avg_rating
      ? (stats.site_avg_rating as Record<string, unknown>)
      : stats;

  if (!root) {
    return 0;
  }

  const count = root._count;
  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

export function readTopExperiences(stats: Record<string, unknown> | null, key?: string) {
  const source = key ? stats?.[key] : stats?.exp;
  return Array.isArray(source)
    ? source.filter(
        (entry): entry is EntityRecord =>
          typeof entry === "object" && entry !== null,
      )
    : [];
}

export function getRatingIconPath(value: number) {
  if (value === 0) return "/assets/theme-mouse/score/a1.svg";
  if (value <= 0.8) return "/assets/theme-mouse/score/b1.svg";
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 1.8) return "/assets/theme-mouse/score/b2.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 2.8) return "/assets/theme-mouse/score/b3.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 3.8) return "/assets/theme-mouse/score/b4.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  if (value <= 4.8) return "/assets/theme-mouse/score/b5.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

export function readNumberValue(entity: EntityRecord, key: string) {
  const value = entity[key];
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

export function readDateValue(entity: EntityRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && !Number.isNaN(new Date(value).getTime())) {
      return value;
    }
  }

  return null;
}

export function normalizeChartDateValue(value: string | null) {
  if (!value) {
    return null;
  }

  const directDate = new Date(value);
  if (!Number.isNaN(directDate.getTime())) {
    return directDate.toISOString();
  }

  const mysqlLikeValue = value.replace(" ", "T");
  const mysqlLikeDate = new Date(mysqlLikeValue);
  if (!Number.isNaN(mysqlLikeDate.getTime())) {
    return mysqlLikeDate.toISOString();
  }

  const utcLikeValue =
    /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(mysqlLikeValue) ? mysqlLikeValue : `${mysqlLikeValue}Z`;
  const utcLikeDate = new Date(utcLikeValue);
  if (!Number.isNaN(utcLikeDate.getTime())) {
    return utcLikeDate.toISOString();
  }

  return null;
}

export function readSiteLabel(record: EntityRecord) {
  const site =
    typeof record.Site === "object" && record.Site ? (record.Site as EntityRecord) : null;
  return resolveEntityTitleOrFallback(site, "Unknown Seller");
}

export function readConditionLabel(record: EntityRecord) {
  const condition =
    typeof record.Condition === "object" && record.Condition
      ? (record.Condition as EntityRecord)
      : null;
  return resolveEntityTitleOrFallback(condition, "Unknown");
}

export function formatCurrency(value: number) {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);

  if (value < 0) {
    return `-${formatted}`;
  }

  return formatted;
}

export function buildRecentNewsPoints(records: EntityRecord[], unknownDateLabel: string = newsDetailEn.analytics.unknownDate) {
  return records
    .map((record) => {
      const date = readDateValue(record, "updated_at", "created_at");
      const ratingValue =
        record.rating && typeof record.rating === "object"
          ? readAverageRating(record.rating as Record<string, unknown>)
          : null;
      return {
        label: date ?? unknownDateLabel,
        value: Number((ratingValue ?? 0).toFixed(2)),
        entity: record,
      } satisfies RecentNewsPoint;
    })
    .filter((entry) => entry.label !== unknownDateLabel);
}

export function buildPricingHistoryEntries(records: EntityRecord[]) {
  return [...records]
    .map((record) => {
      const date = normalizeChartDateValue(readDateValue(record, "start_time", "created_at"));
      if (!date) {
        return null;
      }

      return {
        record,
        date,
        siteLabel: readSiteLabel(record),
        value:
          readNumberValue(record, "price") +
          readNumberValue(record, "shipping") -
          readNumberValue(record, "incentive_amount"),
      } satisfies PricingHistoryEntry;
    })
    .filter((entry): entry is PricingHistoryEntry => Boolean(entry))
    .sort((left, right) => Date.parse(left.date) - Date.parse(right.date));
}

export function buildPricingPredictionSeries(entries: PricingHistoryEntry[]) {
  if (entries.length <= 1) {
    return [] as Array<[string, number]>;
  }

  const firstDate = Date.parse(entries[0].date);
  const points = entries.map((entry) => [
    (Date.parse(entry.date) - firstDate) / 86400000,
    entry.value,
  ]) as Array<[number, number]>;

  const expResult = regression.exponential(points);
  const logResult = regression.logarithmic(points);
  const model = logResult.r2 >= expResult.r2 ? logResult : expResult;
  const spanDays = Math.max(points[points.length - 1][0], 1);
  const predictionDays = Array.from({ length: 8 }, (_, index) =>
    (spanDays / 8) * (index + 1),
  );

  return predictionDays
    .map((day) => {
      const predictionDate = new Date(firstDate + day * 86400000);
      const predictedValue = model.predict(day)[1];
      return [
        predictionDate.toISOString(),
        Number(Math.max(predictedValue, 0).toFixed(2)),
      ] as [string, number];
    })
    .filter((entry): entry is [string, number] => Number.isFinite(entry[1]));
}

export function getComparisonGuidance(
  analytics: NewsAnalyticsBundle,
  messages: ReturnType<typeof getNewsDetailMessages> = newsDetailEn,
): NewsAnalyticsGuidance {
  const itemRating = readAverageRating(analytics.itemStats);
  const siteRating = readAverageRating(analytics.siteStats);
  const guidance = messages.analytics.guidance;

  if (itemRating === null && siteRating === null) {
    return {
      title: guidance.noHistory.title,
      description: guidance.noHistory.description,
    };
  }

  if (itemRating !== null && siteRating !== null) {
    if (itemRating >= 4 && siteRating >= 4) {
      return {
        title: guidance.strong.title,
        description: guidance.strong.description,
      };
    }

    if (itemRating >= 4 && siteRating < 3.5) {
      return {
        title: guidance.goodItemWeakSeller.title,
        description: guidance.goodItemWeakSeller.description,
      };
    }

    if (itemRating < 3.5 && siteRating >= 4) {
      return {
        title: guidance.trustedSellerWeakItem.title,
        description: guidance.trustedSellerWeakItem.description,
      };
    }

    if (itemRating < 3.5 && siteRating < 3.5) {
      return {
        title: guidance.weak.title,
        description: guidance.weak.description,
      };
    }

    return {
      title: guidance.mixed.title,
      description: guidance.mixed.description,
    };
  }

  if (itemRating !== null) {
    return {
      title: guidance.itemOnly.title,
      description: guidance.itemOnly.description,
    };
  }

  return {
    title: guidance.siteOnly.title,
    description: guidance.siteOnly.description,
  };
}
