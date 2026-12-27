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

export function readAggregateCount(source: Record<string, unknown> | null, key: string) {
  const root = readObject(source, key);
  return root ? readNumber(root._count) : null;
}

export function readScoreGroupAverage(scoreGroup: StatsRecord | null | undefined) {
  const avg = readObject(scoreGroup ?? null, "avg");
  const avgValue = avg ? readObject(avg, "_avg") : null;
  const rating = avgValue ? readNumber(avgValue.rating) : null;
  return rating !== null ? rating / 2 : null;
}

export function readScoreGroupCount(scoreGroup: StatsRecord | null | undefined) {
  const avg = readObject(scoreGroup ?? null, "avg");
  return avg ? readNumber(avg._count) ?? 0 : 0;
}

export function buildScoreRows(scoreGroup: StatsRecord | null | undefined) {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  return [5, 4, 3, 2, 1].map((value) => ({
    value,
    count:
      readNumber(
        groups.find((entry) => (readNumber(entry.rating) ?? 0) / 2 === value)?._count,
      ) ?? 0,
  }));
}

const RATING_DISTRIBUTION_COLORS: Record<string, string> = {
  "1": "#ebf9f9",
  "2": "#a7e5e5",
  "3": "#3dc5c5",
  "4": "#00989b",
  "5": "#00606b",
};

export function buildRatingDistributionOption(
  scoreGroup: StatsRecord | null | undefined,
  title: string,
  chartTitle?: string,
): ModernChartOption | null {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  if (!groups.length) {
    return null;
  }

  const data = groups
    .map((entry) => {
      const score = String((readNumber(entry.rating) ?? 0) / 2);
      return {
        id: `score-${score}`,
        label: score,
        value: readNumber(entry._count) ?? 0,
        color: RATING_DISTRIBUTION_COLORS[score] ?? "#94a3b8",
      };
    })
    .filter((entry) => entry.value > 0);

  if (!data.length) {
    return null;
  }

  return {
    chart: "pie",
    innerRadius: 0.36,
    title: chartTitle ?? `${title} Rating Distribution`,
    data,
  };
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
  labels?: { yTitle?: string; relatedItems?: string },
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
    yTitle: labels?.yTitle ?? "Rating",
    data: [
      { name: title, rating: Number((brandRating ?? 0).toFixed(2)) },
      { name: labels?.relatedItems ?? "Related Items", rating: Number((itemRating ?? 0).toFixed(2)) },
    ],
  };
}

export function buildExperienceOption(
  stats: StatsRecord | null,
  labels?: { brandKey?: string; itemsKey?: string },
): ModernChartOption | null {
  const brandExperiences = Array.isArray(stats?.brand_top_exps) ? stats.brand_top_exps : [];
  const itemExperiences = Array.isArray(stats?.brand_item_top_exps)
    ? stats.brand_item_top_exps
    : [];
  const labelsList = Array.from(
    new Set(
      [...brandExperiences, ...itemExperiences]
        .map((entry) => (typeof entry.name === "string" ? entry.name : null))
        .filter((value): value is string => Boolean(value)),
    ),
  );

  if (!labelsList.length) {
    return null;
  }

  const brandKey = labels?.brandKey ?? "Brand";
  const itemsKey = labels?.itemsKey ?? "Items";

  return {
    chart: "bar",
    indexBy: "label",
    keys: [brandKey, itemsKey],
    groupMode: "grouped",
    data: labelsList.map((label) => {
      const brandTarget = brandExperiences.find((entry) => entry.name === label);
      const itemTarget = itemExperiences.find((entry) => entry.name === label);
      return {
        label,
        [brandKey]: brandTarget ? readExperienceCount(brandTarget) : 0,
        [itemsKey]: itemTarget ? readExperienceCount(itemTarget) : 0,
      };
    }),
  };
}

export function buildCatalogReleaseYearOption(
  latestRatedItems: EntityRecord[],
  yTitle = "Rated Items",
): ModernChartOption | null {
  const counts = new Map<string, number>();

  for (const entry of latestRatedItems) {
    const itemNode =
      typeof entry.Entity === "object" && entry.Entity && "Item" in entry.Entity
        ? ((entry.Entity as { Item?: EntityRecord }).Item ?? null)
        : null;
    const rawYear = itemNode?.year;
    if (typeof rawYear === "number" || (typeof rawYear === "string" && rawYear.trim())) {
      const key = String(rawYear).trim();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const entries = Array.from(counts.entries()).sort(([left], [right]) =>
    left.localeCompare(right),
  );

  if (!entries.length) {
    return null;
  }

  return {
    chart: "bar",
    indexBy: "year",
    keys: ["items"],
    yTitle,
    data: entries.map(([year, items]) => ({ year, items })),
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
