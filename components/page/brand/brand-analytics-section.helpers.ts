import { ModernChartOption } from "@/components/charts/modern-chart-surface";
import { EntityRecord, StatsRecord } from "@/lib/stingy-mouse-api";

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

export function readObject(source: Record<string, unknown> | null, key: string) {
  if (!source) {
    return null;
  }

  const value = source[key];
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

export function readAverageRating(source: Record<string, unknown> | null, key: string) {
  const root = readObject(source, key);
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

export function readExperienceCount(entry: EntityRecord) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue && "experience_id" in countValue) {
    return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
  }

  return 0;
}

export function buildComparisonOption(
  title: string,
  stats: StatsRecord | null,
): ModernChartOption | null {
  const brandRating = readAverageRating(stats, "brand_avg_rating");
  const itemRating = readAverageRating(stats, "brand_item_aggr_avg_rating");

  if (brandRating === null && itemRating === null) {
    return null;
  }

  return {
    chart: "bar",
    indexBy: "name",
    keys: ["rating"],
    yTitle: "Rating",
    data: [
      { name: title, rating: Number((brandRating ?? 0).toFixed(2)) },
      { name: "Related Items", rating: Number((itemRating ?? 0).toFixed(2)) },
    ],
  };
}

export function buildExperienceOption(stats: StatsRecord | null): ModernChartOption | null {
  const brandExperiences = Array.isArray(stats?.brand_top_exps) ? stats.brand_top_exps : [];
  const itemExperiences = Array.isArray(stats?.brand_item_top_exps)
    ? stats.brand_item_top_exps
    : [];
  const labels = Array.from(
    new Set(
      [...brandExperiences, ...itemExperiences]
        .map((entry) => (typeof entry.name === "string" ? entry.name : null))
        .filter((value): value is string => Boolean(value)),
    ),
  );

  if (!labels.length) {
    return null;
  }

  return {
    chart: "bar",
    indexBy: "label",
    keys: ["Brand", "Items"],
    groupMode: "grouped",
    data: labels.map((label) => {
      const brandTarget = brandExperiences.find((entry) => entry.name === label);
      const itemTarget = itemExperiences.find((entry) => entry.name === label);
      return {
        label,
        Brand: brandTarget ? readExperienceCount(brandTarget) : 0,
        Items: itemTarget ? readExperienceCount(itemTarget) : 0,
      };
    }),
  };
}

export function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}
