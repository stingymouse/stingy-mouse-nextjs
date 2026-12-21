"use client";

import Link from "next/link";
import { Checkbox } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import regression from "regression";

import {
  ModernChartSurface,
  type ModernChartOption,
  type ModernChartScatterSeries,
} from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
  buildPricingScatterOption,
  extractChartPointEntity,
  formatAnalyticsUsd,
} from "@/components/page/shared/analytics-primitives";
import {
  ItemAnalyticsBundle,
  EntityRecord,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";
import { STINGYMOUSE_PALETTE } from "@/lib/theme-tokens";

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
    /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(mysqlLikeValue)
      ? mysqlLikeValue
      : `${mysqlLikeValue}Z`;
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

function buildNormalizedPricingEntries(records: EntityRecord[]) {
  return [...records]
    .map((record) => {
      const date = normalizeChartDateValue(
        readDateValue(record, "start_time", "created_at"),
      );
      return {
        record,
        date,
        value:
          readNumberValue(record, "price") +
          readNumberValue(record, "shipping") -
          readNumberValue(record, "incentive_amount"),
      };
    })
    .filter((entry): entry is { record: EntityRecord; date: string; value: number } =>
      Boolean(entry.date),
    )
    .sort((left, right) => Date.parse(left.date) - Date.parse(right.date));
}

function buildPricingOption(
  sorted: Array<{ record: EntityRecord; date: string; value: number }>,
  showAverage: boolean,
  showPrediction: boolean,
): ModernChartOption | null {
  if (!sorted.length) {
    return null;
  }

  const firstDate = Date.parse(sorted[0].date);
  const scatter = sorted.map((entry) => ({
    x: Number(((Date.parse(entry.date) - firstDate) / 86400000).toFixed(1)),
    y: Number(entry.value.toFixed(2)),
    entity: entry.record,
  }));

  const series: ModernChartScatterSeries[] = [
    { id: "Price history", color: STINGYMOUSE_PALETTE.brand500, data: scatter },
  ];

  if (showPrediction && sorted.length > 1) {
    const points = sorted
      .map(
        (entry) =>
          [
            (Date.parse(entry.date) - firstDate) / 86400000,
            entry.value,
          ] as [number, number],
      )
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
        series.push({ id: "Price Prediction", color: STINGYMOUSE_PALETTE.accentOcean, data: prediction });
      }
    }
  }

  const averageValue =
    scatter.reduce((sum, point) => sum + point.y, 0) / scatter.length;

  return buildPricingScatterOption({
    series,
    showAverage,
    averageValue,
    averageLabel: "Average",
    averageStroke: STINGYMOUSE_PALETTE.accentAmber,
  });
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

  const itemRating = readAverageRating(analytics.itemStats);
  const brandRating = readAverageRating(analytics.brandStats);
  const comparisonOption = buildRatingComparisonOption(
    itemName,
    brandName,
    analytics,
  );
  const recentBrandNewsOption = buildRecentBrandNewsOption(analytics.recentBrandNews);
  const sortedPricing = buildNormalizedPricingEntries(analytics.pricingRecords);
  const pricingOption = buildPricingOption(
    sortedPricing,
    showAverage,
    showPrediction,
  );

  const avgPrice = sortedPricing.length
    ? sortedPricing.reduce((sum, entry) => sum + entry.value, 0) / sortedPricing.length
    : null;
  const minPrice = sortedPricing.length
    ? Math.min(...sortedPricing.map((entry) => entry.value))
    : null;

  const handleNewsClick = (params: unknown) => {
    const target = extractChartPointEntity(params);
    if (target) {
      router.push(`/news-detail/${resolveEntityId(target)}`);
    }
  };

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow="Analytics"
        title="Pricing and brand context for this item."
        action={
          brandId ? (
            <Link
              href={`/brand-detail/${brandId}`}
              className="inline-flex items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              {brandName}
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnalyticsKpiCard
          label="Item Rating"
          value={itemRating !== null ? `${itemRating.toFixed(2)} / 5` : "—"}
          detail="Objective average"
          accent="brand"
        />
        <AnalyticsKpiCard
          label="Brand Rating"
          value={brandRating !== null ? `${brandRating.toFixed(2)} / 5` : "—"}
          detail={brandName}
          accent="ocean"
        />
        <AnalyticsKpiCard
          label="Average Price"
          value={avgPrice !== null ? formatAnalyticsUsd(avgPrice) : "—"}
          detail={`${sortedPricing.length.toLocaleString()} price points`}
          accent="emerald"
        />
        <AnalyticsKpiCard
          label="Lowest Price"
          value={minPrice !== null ? formatAnalyticsUsd(minPrice) : "—"}
          detail="Net after shipping & incentives"
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr] xl:items-stretch">
        <div className="flex flex-col gap-6">
          <AnalyticsChartCard
            eyebrow="Rating Signal"
            title="Item vs Brand Rating Comparison"
            description="Compare objective item and brand ratings side by side for this item."
          >
            <ModernChartSurface
              option={comparisonOption}
              height={240}
              emptyMessage="Rating comparison is not available for this item yet."
            />
          </AnalyticsChartCard>

          <AnalyticsChartCard
            eyebrow="Brand Pulse"
            title="Latest Price Updates From This Brand"
            description="Click a bar to open the related news record."
            className="flex-1"
          >
            <ModernChartSurface
              option={recentBrandNewsOption}
              height={260}
              emptyMessage="Recent brand updates are not available yet."
              onPointClick={handleNewsClick}
            />
          </AnalyticsChartCard>
        </div>

        <AnalyticsChartCard
          eyebrow="Price History"
          title={`${itemName} Pricing`}
          description="Historical public news pricing with average and prediction toggles."
          controls={
            <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs font-medium text-[var(--sm-text-secondary)]">
              <Checkbox
                checked={showAverage}
                onChange={(event) => setShowAverage(event.target.checked)}
              >
                Show average pricing
              </Checkbox>
              <Checkbox
                checked={showPrediction}
                onChange={(event) => setShowPrediction(event.target.checked)}
              >
                Show price prediction
              </Checkbox>
            </div>
          }
          className="h-full"
        >
          <div className="flex-1">
            <ModernChartSurface
              option={pricingOption}
              height={500}
              emptyMessage="Pricing analytics are not available for this item yet."
              onPointClick={handleNewsClick}
            />
          </div>
        </AnalyticsChartCard>
      </div>
    </section>
  );
}
