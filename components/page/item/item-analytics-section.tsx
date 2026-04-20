"use client";

import Link from "next/link";
import { Checkbox } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import regression from "regression";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import {
  ItemAnalyticsBundle,
  LegacyEntity,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemAnalyticsSectionProps = {
  entity: LegacyEntity | null;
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

function getNestedEntity(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readNumberValue(entity: LegacyEntity, key: string) {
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

function readDateValue(entity: LegacyEntity, ...keys: string[]) {
  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && !Number.isNaN(new Date(value).getTime())) {
      return value;
    }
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
  const values = [
    { name: itemName, value: itemRating ?? 0 },
    { name: brandName, value: brandRating ?? 0 },
  ];

  if (!itemRating && !brandRating) {
    return null;
  }

  return {
    grid: { top: 18, right: 18, bottom: 18, left: 90 },
    xAxis: {
      type: "value",
      max: 5,
      axisLabel: { color: "#6b7280" },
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
            params.dataIndex === 0 ? "#00989b" : "#94a3b8",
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

function buildRecentBrandNewsOption(records: LegacyEntity[]) {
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
  records: LegacyEntity[],
  showAverage: boolean,
  showPrediction: boolean,
) {
  const sorted = [...records]
    .map((record) => {
      const date = readDateValue(record, "start_time", "created_at");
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
        const day = (spanDays / 7) * index;
        const predictedValue = result.predict(day)[1];
        return [
          new Date(firstDate + day * 86400000).toISOString(),
          Number(Math.max(predictedValue, 0).toFixed(2)),
        ];
      });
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
              Pulled from the Nest `item/stats` and `brand/compare` endpoints.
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
                      ? ((params.data as { entity?: LegacyEntity }).entity ?? null)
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
                    ? ((params.data as { entity?: LegacyEntity }).entity ?? null)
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
