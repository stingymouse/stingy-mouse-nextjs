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

export function buildComparisonOption(title: string, stats: StatsRecord | null) {
  const brandRating = readAverageRating(stats, "brand_avg_rating");
  const itemRating = readAverageRating(stats, "brand_item_aggr_avg_rating");

  if (brandRating === null && itemRating === null) {
    return null;
  }

  const values = [
    { name: title, value: brandRating ?? 0 },
    { name: "Related Items", value: itemRating ?? 0 },
  ];

  return {
    grid: { top: 18, right: 18, bottom: 18, left: 110 },
    xAxis: {
      type: "value",
      min: 0,
      max: 5,
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: values.map((entry) => entry.name),
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    series: [
      {
        type: "bar",
        data: values.map((entry) => entry.value),
        barWidth: 28,
        itemStyle: {
          color: (params: { dataIndex: number }) =>
            params.dataIndex === 0 ? "#00989b" : "#7bc6c5",
        },
        label: {
          show: true,
          position: "right",
          color: "#0f172a",
          formatter: (params: { value: number }) => params.value.toFixed(2),
        },
      },
    ],
  };
}

export function buildExperienceOption(stats: StatsRecord | null) {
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
    grid: { top: 18, right: 18, bottom: 40, left: 88 },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: {
      bottom: 0,
      textStyle: { color: "#64748b" },
    },
    xAxis: {
      type: "value",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    series: [
      {
        name: "Brand",
        type: "bar",
        data: labels.map((label) => {
          const target = brandExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#00989b" },
      },
      {
        name: "Items",
        type: "bar",
        data: labels.map((label) => {
          const target = itemExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#94a3b8" },
      },
    ],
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
