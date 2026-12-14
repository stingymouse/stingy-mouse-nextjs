"use client";

import Link from "next/link";
import { Checkbox } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import regression from "regression";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import {
  ItemAnalyticsBundle,
  EntityRecord,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemAnalyticsSectionProps = {
  entity: EntityRecord | null;
  analytics: ItemAnalyticsBundle;
};

function readAverageRating(stats: Record<string, unknown> | null) {
  const root =
    stats && typeof stats.brand_avg_rating === "object" && stats.brand_avg_rating
      ? (stats.brand_avg_rating as Record<string, unknown>)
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

function readRatingCount(stats: Record<string, unknown> | null) {
  const root =
    stats && typeof stats.brand_avg_rating === "object" && stats.brand_avg_rating
      ? (stats.brand_avg_rating as Record<string, unknown>)
      : stats;

  if (!root) {
    return 0;
  }

  const count = root._count;
  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

function getRatingIconPath(value: number) {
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

function getNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function readNumberValue(entity: EntityRecord, key: string) {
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

function readDateValue(entity: EntityRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && !Number.isNaN(new Date(value).getTime())) {
      return value;
    }
  }
  return null;
}

function normalizeChartDateValue(value: string | null) {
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

function buildRatingComparisonOption(
  itemName: string,
  brandName: string,
  analytics: ItemAnalyticsBundle,
) {
  const itemRating = readAverageRating(analytics.itemStats);
  const brandRating = readAverageRating(analytics.brandStats);
  const itemCount = readRatingCount(analytics.itemStats);
  const brandCount = readRatingCount(analytics.brandStats);

  if (!itemRating && !brandRating) {
    return null;
  }

  return {
    color: ["#5c78d6", "#84c65a"],
    tooltip: { show: false },
    series: [
      {
        type: "gauge",
        min: 0,
        max: 5,
        startAngle: 90,
        endAngle: -270,
        center: ["50%", "54%"],
        radius: "88%",
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        progress: {
          show: true,
          overlap: false,
          roundCap: true,
          clip: false,
          width: 18,
          itemStyle: {
            borderWidth: 1,
            borderColor: "#4a5568",
          },
        },
        axisLine: {
          lineStyle: {
            width: 42,
            color: [[1, "#dfe5f4"]],
          },
        },
        detail: {
          show: true,
          color: "#0f172a",
          fontSize: 13,
          formatter: (value: number) => value.toFixed(2),
          rich: {
            ratingIcon: {
              width: 30,
              height: 30,
              align: "center",
              backgroundColor: {
                image: getRatingIconPath(Math.max(itemRating ?? 0, brandRating ?? 0)),
              },
            },
          },
        },
        title: {
          fontSize: 13,
          color: "#5b6470",
          width: 124,
          overflow: "truncate",
          backgroundColor: "#e8edf7",
          borderRadius: 4,
          padding: [4, 8],
        },
        data: [
          {
            value: itemRating ?? 0,
            name: itemName,
            title: {
              offsetCenter: ["0%", "-24%"],
            },
            detail: {
              offsetCenter: ["0%", "-6%"],
              formatter: `{ratingIcon|} ${(itemRating ?? 0).toFixed(2)} (${itemCount})`,
            },
          },
          {
            value: brandRating ?? 0,
            name: brandName,
            title: {
              offsetCenter: ["0%", "16%"],
            },
            detail: {
              offsetCenter: ["0%", "34%"],
              formatter: `{ratingIcon|} ${(brandRating ?? 0).toFixed(2)} (${brandCount})`,
            },
          },
        ],
      },
    ],
  };
}

function buildRecentBrandNewsOption(records: EntityRecord[]) {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "created_at", "updated_at");
      const rating =
        record.rating && typeof record.rating === "object"
          ? readAverageRating(record.rating as Record<string, unknown>)
          : null;
      return {
        label: date ? new Date(date).toLocaleDateString("en-US") : "Unknown",
        value: rating ?? 0,
        entity: record,
      };
    })
    .filter((entry) => entry.label);

  if (!points.length) {
    return null;
  }

  return {
    grid: { top: 18, right: 18, bottom: 40, left: 48 },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    xAxis: {
      type: "category",
      data: points.map((entry) => entry.label),
      axisLabel: { color: "#475569", rotate: 24 },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 5,
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    series: [
      {
        type: "bar",
        data: points.map((entry) => ({
          value: entry.value,
          entity: entry.entity,
        })),
        itemStyle: { color: "#0f766e" },
      },
    ],
  };
}

function buildPricingOption(
  records: EntityRecord[],
  showAverage: boolean,
  showPrediction: boolean,
) {
  const sorted = [...records]
    .map((record) => {
      const date = normalizeChartDateValue(readDateValue(record, "start_time", "created_at"));
      return {
        record,
        date,
        value:
          readNumberValue(record, "price") +
          readNumberValue(record, "shipping") -
          readNumberValue(record, "incentive_amount"),
      };
    })
    .filter((entry) => entry.date)
    .sort((left, right) => Date.parse(left.date ?? "") - Date.parse(right.date ?? ""));

  if (!sorted.length) {
    return null;
  }

  const scatter = sorted.map((entry) => ({
    value: [entry.date, Number(entry.value.toFixed(2))],
    entity: entry.record,
  }));

  let prediction: Array<[string, number]> = [];
  if (showPrediction && sorted.length > 1) {
    const firstDate = Date.parse(sorted[0].date ?? "");
    const points = sorted
      .map((entry) => [
        (Date.parse(entry.date ?? "") - firstDate) / 86400000,
        entry.value,
      ] as [number, number])
      .slice(1);

    if (points.length) {
      const result = regression.logarithmic(points);
      const spanDays = Math.max(points[points.length - 1][0], 1);
      prediction = Array.from({ length: 8 }, (_, index) => {
        const day = (spanDays / 8) * (index + 1);
        const predictedValue = result.predict(day)[1];
        return [
          new Date(firstDate + day * 86400000).toISOString(),
          Number(Math.max(predictedValue, 0).toFixed(2)),
        ] as [string, number];
      }).filter((entry): entry is [string, number] => Number.isFinite(entry[1]));
    }
  }

  return {
    grid: { top: 18, right: 24, bottom: 44, left: 58 },
    tooltip: {
      trigger: "item",
      valueFormatter: (value: number) => `$${value.toFixed(2)}`,
    },
    xAxis: {
      type: "time",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#eef7f6" } },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        color: "#64748b",
        formatter: (value: number) => `$${value}`,
      },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    series: [
      {
        type: "scatter",
        symbolSize: 16,
        data: scatter,
        itemStyle: { color: "#00989b" },
        ...(showAverage
          ? {
              markLine: {
                silent: true,
                symbol: "none",
                lineStyle: { color: "#f97316", type: "dashed" },
                label: { color: "#c2410c", formatter: "Average" },
                data: [{ type: "average", name: "Average" }],
              },
            }
          : {}),
      },
      ...(prediction.length
        ? [
            {
              type: "line",
              data: prediction,
              smooth: true,
              symbol: "none",
              lineStyle: { color: "#334155", width: 2, type: "dashed" },
            },
          ]
        : []),
    ],
  };
}

export function ItemAnalyticsSection({
  entity,
  analytics,
}: ItemAnalyticsSectionProps) {
  const router = useRouter();
  const brand = getNestedEntity(entity, "Brand");
  const itemName = entity ? resolveEntityTitle(entity, "Item") : "Item";
  const brandId = brand ? resolveEntityId(brand, "") : "";
  const brandName = brand ? resolveEntityTitle(brand, "Brand") : "Brand";
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const comparisonOption = buildRatingComparisonOption(
    itemName,
    brandName,
    analytics,
  );
  const recentBrandNewsOption = buildRecentBrandNewsOption(analytics.recentBrandNews);
  const pricingOption = buildPricingOption(
    analytics.pricingRecords,
    showAverage,
    showPrediction,
  );

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
            Analytics
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">
            Pricing and brand context for this item.
          </h2>
        </div>
        {brandId ? (
          <Link href={`/brand-detail/${brandId}`} className="text-sm text-slate-600">
            {brandName}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h3 className="text-lg font-semibold text-slate-900">
              Item vs Brand Rating Comparison
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Compare objective item and brand ratings side by side for this item.
            </p>
            <div className="mt-5">
              <EChartsSurface
                option={comparisonOption}
                height={240}
                emptyMessage="Rating comparison is not available for this item yet."
              />
            </div>
          </div>

          <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h3 className="text-lg font-semibold text-slate-900">
              Latest Price Updates From This Brand
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Click a bar to open the related news record.
            </p>
            <div className="mt-5">
              <EChartsSurface
                option={recentBrandNewsOption}
                height={280}
                emptyMessage="Recent brand updates are not available yet."
                onPointClick={(params) => {
                  const target =
                    typeof params === "object" &&
                    params &&
                    "data" in params &&
                    typeof params.data === "object" &&
                    params.data &&
                    "entity" in params.data
                      ? ((params.data as { entity?: EntityRecord }).entity ?? null)
                      : null;

                  if (target) {
                    router.push(`/news-detail/${resolveEntityId(target)}`);
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{itemName} Pricing</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Historical public news pricing with average and prediction toggles.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <Checkbox checked={showAverage} onChange={(event) => setShowAverage(event.target.checked)}>
                Show average pricing
              </Checkbox>
              <Checkbox checked={showPrediction} onChange={(event) => setShowPrediction(event.target.checked)}>
                Show price prediction
              </Checkbox>
            </div>
          </div>
          <div className="mt-5">
            <EChartsSurface
              option={pricingOption}
              height={620}
              emptyMessage="Pricing analytics are not available for this item yet."
              onPointClick={(params) => {
                const target =
                  typeof params === "object" &&
                  params &&
                  "data" in params &&
                  typeof params.data === "object" &&
                  params.data &&
                  "entity" in params.data
                    ? ((params.data as { entity?: EntityRecord }).entity ?? null)
                    : null;

                if (target) {
                  router.push(`/news-detail/${resolveEntityId(target)}`);
                }
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
