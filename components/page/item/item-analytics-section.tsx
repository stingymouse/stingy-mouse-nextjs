"use client";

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
  buildPricingScatterOption,
  extractChartPointEntity,
  formatAnalyticsUsd,
} from "@/components/page/shared/analytics-primitives";
import { readNumber } from "@/components/page/shared/entity-detail-format";
import { RatingSignalChart } from "@/components/page/shared/rating-signal-chart";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  ItemAnalyticsBundle,
  EntityRecord,
  formatDateLabel,
  resolveEntityId,
  resolveEntityTitle,
  resolveItemBrandEntity,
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

function getNewsHref(record: EntityRecord | null | undefined) {
  const id = record ? resolveEntityId(record, "") : "";
  return id ? `/news-detail/${encodeURIComponent(id)}` : undefined;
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

function buildNormalizedPricingEntries(records: EntityRecord[]) {
  return records
    .flatMap((record) => {
      const date = normalizeChartDateValue(
        readDateValue(record, "start_time", "created_at"),
      );
      const price = readNumber(
        typeof record.price === "string" ? record.price.trim() || null : record.price,
      );
      if (!date || price === null || !Number.isFinite(price) || price < 0 || record.archived === true) {
        return [];
      }

      return [{
        record,
        date,
        value: price + (readNumber(record.shipping) ?? 0) - (readNumber(record.incentive_amount) ?? 0),
      }];
    })
    .sort((left, right) => Date.parse(left.date) - Date.parse(right.date));
}

function buildPricingOption(
  sorted: Array<{ record: EntityRecord; date: string; value: number }>,
  showAverage: boolean,
  showPrediction: boolean,
  labels: { history: string; prediction: string; average: string },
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
    { id: labels.history, color: "#00b3b3", data: scatter },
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
        series.push({ id: labels.prediction, color: "#38bdf8", data: prediction });
      }
    }
  }

  const averageValue =
    scatter.reduce((sum, point) => sum + point.y, 0) / scatter.length;

  return buildPricingScatterOption({
    series,
    showAverage,
    averageValue,
    averageLabel: labels.average,
    averageStroke: "#f59e0b",
  });
}

export function ItemAnalyticsSection({
  entity,
  analytics,
}: ItemAnalyticsSectionProps) {
  const router = useRouter();
  const locale = useLocaleOrDefault();
  const copy = getEntityDetailMessages(locale).itemAnalytics;
  const brand = resolveItemBrandEntity(entity);
  const itemName = entity ? resolveEntityTitle(entity, copy.itemFallback) : copy.itemFallback;
  const brandId = brand ? resolveEntityId(brand, "") : "";
  const brandName = brand ? resolveEntityTitle(brand, copy.brandFallback) : copy.brandFallback;
  const brandHref = brandId ? `/brand-detail/${encodeURIComponent(brandId)}` : undefined;
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const itemRating = readAverageRating(analytics.itemStats);
  const brandRating = readAverageRating(analytics.brandStats);
  const comparisonRatings = [
    {
      label: copy.itemRatingLabel,
      name: itemName,
      value: itemRating,
      color: "var(--sm-accent-ocean)",
      includeInChart: Boolean(entity),
    },
    {
      label: copy.brandRatingLabel,
      name: brandName,
      value: brandRating,
      color: "var(--sm-accent-amber)",
      href: brandHref,
      includeInChart: Boolean(brand),
    },
  ].filter(({ value, includeInChart }) => value !== null || includeInChart);
  const sortedPricing = buildNormalizedPricingEntries(analytics.pricingRecords);
  const pricingOption = buildPricingOption(
    sortedPricing,
    showAverage,
    showPrediction,
    {
      history: copy.priceHistorySeries,
      prediction: copy.pricePredictionSeries,
      average: copy.averageLabel,
    },
  );

  const avgPrice = sortedPricing.length
    ? sortedPricing.reduce((sum, entry) => sum + entry.value, 0) / sortedPricing.length
    : null;
  const lowestPrice = sortedPricing.reduce<(typeof sortedPricing)[number] | undefined>(
    (lowest, entry) => !lowest || entry.value < lowest.value ? entry : lowest,
    undefined,
  );
  const latestPrice = sortedPricing.at(-1);

  const handleNewsClick = (params: unknown) => {
    const href = getNewsHref(extractChartPointEntity(params));
    if (href) {
      router.push(href);
    }
  };

  return (
    <section className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsKpiCard
          label={copy.kpiAvgPrice}
          value={avgPrice !== null ? formatAnalyticsUsd(avgPrice) : "—"}
          detail={formatMessage(copy.kpiPricePoints, {
            count: sortedPricing.length.toLocaleString(),
          })}
          accent="emerald"
        />
        <AnalyticsKpiCard
          label={copy.kpiLowestPrice}
          value={lowestPrice ? formatAnalyticsUsd(lowestPrice.value) : "—"}
          detail={copy.kpiLowestDetail}
          accent="amber"
          href={getNewsHref(lowestPrice?.record)}
        />
        <AnalyticsKpiCard
          label={copy.kpiLatestPrice}
          value={latestPrice ? formatAnalyticsUsd(latestPrice.value) : "—"}
          detail={latestPrice ? formatDateLabel(latestPrice.date) : undefined}
          accent="coral"
          href={getNewsHref(latestPrice?.record)}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.ratingSignalEyebrow}
          title={copy.ratingSignalTitle}
          description={copy.ratingSignalDescription}
        >
          <RatingSignalChart
            rows={comparisonRatings}
            emptyMessage={copy.ratingSignalEmpty}
            listAriaLabel={copy.ratingValuesAria}
            noValueLabel={copy.notAvailable}
            showRowsWhenEmpty={false}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.priceHistoryEyebrow}
          title={formatMessage(copy.priceHistoryTitle, { itemName })}
          description={copy.priceHistoryDescription}
          controls={
            <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs font-medium text-[var(--sm-text-secondary)]">
              <Checkbox
                checked={showAverage}
                onChange={(event) => setShowAverage(event.target.checked)}
              >
                {copy.showAveragePricing}
              </Checkbox>
              <Checkbox
                checked={showPrediction}
                onChange={(event) => setShowPrediction(event.target.checked)}
              >
                {copy.showPricePrediction}
              </Checkbox>
            </div>
          }
          className="h-full"
        >
          <div className="flex-1">
            <ModernChartSurface
              option={pricingOption}
              height={500}
              emptyMessage={copy.priceHistoryEmpty}
              onPointClick={handleNewsClick}
            />
          </div>
        </AnalyticsChartCard>
      </div>
    </section>
  );
}
