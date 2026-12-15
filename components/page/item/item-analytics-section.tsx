"use client";

import Link from "next/link";
import { Checkbox } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import regression from "regression";

import { ModernChartSurface, type ModernChartOption, type ModernChartScatterSeries } from "@/components/charts/modern-chart-surface";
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
): ModernChartOption | null {
  const itemRating = readAverageRating(analytics.itemStats);
  const brandRating = readAverageRating(analytics.brandStats);

  if (!itemRating && !brandRating) {
    return null;
  }

  return {
    chart: "gauge",
    min: 0,
    max: 5,
    data: [
      { value: Number((itemRating ?? 0).toFixed(2)), label: itemName },
      { value: Number((brandRating ?? 0).toFixed(2)), label: brandName },
    ],
  };
}

function buildRecentBrandNewsOption(records: EntityRecord[]): ModernChartOption | null {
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
    chart: "bar",
    indexBy: "label",
    keys: ["rating"],
    yTitle: "Rating",
    data: points.map((entry) => ({
      label: entry.label,
      rating: entry.value,
      entity: entry.entity,
    })),
  };
}

function buildPricingOption(
  records: EntityRecord[],
  showAverage: boolean,
  showPrediction: boolean,
): ModernChartOption | null {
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

  const firstDate = Date.parse(sorted[0].date ?? "");
  const scatter = sorted
    .map((entry) => {
      const day = (Date.parse(entry.date ?? "") - firstDate) / 86400000;
      return Number.isFinite(day)
        ? {
            x: Number(day.toFixed(1)),
            y: Number(entry.value.toFixed(2)),
            entity: entry.record,
          }
        : null;
    })
    .filter(
      (point): point is { x: number; y: number; entity: EntityRecord } =>
        Boolean(point),
    );

  if (!scatter.length) {
    return null;
  }

  const series: ModernChartScatterSeries[] = [
    { id: "Price history", color: "#00989b", data: scatter },
  ];

  if (showPrediction && sorted.length > 1) {
    const points = sorted
      .map((entry) => [
        (Date.parse(entry.date ?? "") - firstDate) / 86400000,
        entry.value,
      ] as [number, number])
      .slice(1);

    if (points.length) {
      const result = regression.logarithmic(points);
      const spanDays = Math.max(points[points.length - 1][0], 1);
      const prediction = Array.from({ length: 8 }, (_, index) => {
        const day = (spanDays / 8) * (index + 1);
        const predictedValue = result.predict(day)[1];
        return Number.isFinite(predictedValue)
          ? {
              x: Number(day.toFixed(1)),
              y: Number(Math.max(predictedValue, 0).toFixed(2)),
            }
          : null;
      }).filter((point): point is { x: number; y: number } => Boolean(point));

      if (prediction.length) {
        series.push({ id: "Price Prediction", color: "#334155", data: prediction });
      }
    }
  }

  const averageValue =
    scatter.reduce((sum, point) => sum + point.y, 0) / scatter.length;

  return {
    chart: "scatter",
    data: series,
    xTitle: "Days from first update",
    yTitle: "$",
    ...(showAverage
      ? {
          markers: [
            {
              id: "average",
              type: "line",
              axis: "y",
              value: Number(averageValue.toFixed(2)),
              label: "Average",
              stroke: "#f97316",
            },
          ],
        }
      : {}),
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
              <ModernChartSurface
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
              <ModernChartSurface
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
            <ModernChartSurface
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
