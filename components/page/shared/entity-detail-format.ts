import { ModernChartOption } from "@/components/charts/modern-chart-surface";
import { EntityRecord } from "@/lib/stingy-mouse-api";

export function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function readPublishedState(record: Record<string, unknown> | null | undefined) {
  const value = record?.published;

  if (value === false || value === 0 || value === "0") {
    return false;
  }

  if (typeof value === "string" && value.trim().toLowerCase() === "false") {
    return false;
  }

  return true;
}

export function readString(entity: EntityRecord | null, keys: string[]) {
  if (!entity) {
    return null;
  }

  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

export function readObject(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

export function readAverageRating(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

export function readAggregateCount(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const count = root ? readNumber(root._count) : null;
  return count !== null ? count : null;
}

export function formatPrice(value: unknown) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatRelativeDate(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (absDays >= 365) {
    return formatter.format(Math.round(diffDays / 365), "year");
  }
  if (absDays >= 30) {
    return formatter.format(Math.round(diffDays / 30), "month");
  }
  if (absDays >= 7) {
    return formatter.format(Math.round(diffDays / 7), "week");
  }

  return formatter.format(diffDays, "day");
}

function readTrendPoints(payload: EntityRecord | null) {
  if (
    payload &&
    "default" in payload &&
    typeof payload.default === "object" &&
    payload.default &&
    "timelineData" in payload.default &&
    Array.isArray(payload.default.timelineData)
  ) {
    return filterTrendDataToTwoYears(payload.default.timelineData as EntityRecord[]);
  }

  return [];
}

function filterTrendDataToTwoYears(timelineData: EntityRecord[]) {
  if (!timelineData.length) {
    return timelineData;
  }

  const now = new Date();
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(now.getFullYear() - 2);

  return timelineData.filter((point) => {
    const formattedTime =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;

    if (!formattedTime) {
      return false;
    }

    try {
      const date = new Date(formattedTime);
      return !Number.isNaN(date.getTime()) && date >= twoYearsAgo;
    } catch {
      return false;
    }
  });
}

export function buildTrendOption(payload: EntityRecord | null) {
  const points = readTrendPoints(payload);
  if (!points.length) {
    return null;
  }

  const labels: string[] = [];
  const values: number[] = [];

  for (const point of points) {
    const label =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;
    const rawValue =
      "value" in point && Array.isArray(point.value)
        ? point.value[0]
        : "formattedValue" in point && Array.isArray(point.formattedValue)
          ? point.formattedValue[0]
          : null;
    const numericValue =
      typeof rawValue === "number"
        ? rawValue
        : typeof rawValue === "string"
          ? Number(rawValue.replace(/[^\d.-]/g, ""))
          : null;

    if (label && numericValue !== null && Number.isFinite(numericValue)) {
      labels.push(label);
      values.push(numericValue);
    }
  }

  if (!labels.length) {
    return null;
  }

  return {
    chart: "bar",
    indexBy: "label",
    keys: ["value"],
    data: labels.map((label, index) => ({
      label,
      value: values[index],
    })),
  } satisfies ModernChartOption;
}

export function readKeywordArticles(payload: EntityRecord | null) {
  if (payload && "articles" in payload && Array.isArray(payload.articles)) {
    return payload.articles as EntityRecord[];
  }

  return [];
}
export function readTrimmedString(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function readBooleanLike(value: unknown) {
  return value === true || value === 1 || value === "1";
}

export function readStringArray(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value.filter(
    (entry): entry is string =>
      typeof entry === "string" && entry.trim().length > 0,
  );
}
