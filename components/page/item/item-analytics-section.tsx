"use client";

import { ArrowRightOutlined } from "@ant-design/icons";
import { Checkbox } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import regression from "regression";

import {
  ModernChartSurface,
  type ModernChartOption,
  type ModernChartRadialBarOption,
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

function formatRating(value: number | null, notAvailable: string) {
  return value === null ? notAvailable : `${value === 0 ? "0" : value.toFixed(2)} / 5`;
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
    { label: copy.itemRatingLabel, name: itemName, value: itemRating, color: "var(--sm-accent-ocean)", hasEntity: Boolean(entity) },
    { label: copy.brandRatingLabel, name: brandName, value: brandRating, color: "var(--sm-accent-amber)", href: brandHref, hasEntity: Boolean(brand) },
  ].filter(({ value, hasEntity }) => value !== null || hasEntity);
  const comparisonOption: ModernChartRadialBarOption | null = comparisonRatings.length ? {
    chart: "radial-bar",
    data: comparisonRatings.map(({ label, value, color }) => ({
      id: label,
      data: [{ x: label, y: Number((value ?? 0).toFixed(2)), color }],
    })),
    minValue: 0,
    maxValue: 5,
    startAngle: 0,
    endAngle: 270,
  } : null;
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
          <div className="flex flex-1 flex-col justify-center gap-3">
            <div aria-hidden={comparisonOption ? true : undefined}>
              <ModernChartSurface
                option={comparisonOption}
                height={232}
                emptyMessage={copy.ratingSignalEmpty}
              />
            </div>
            {comparisonRatings.length ? (
              <ul className="space-y-2" aria-label={copy.ratingValuesAria}>
                {comparisonRatings.map(({ label, name, value, color, href }) => {
                  const rowClassName = "flex min-w-0 items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5";
                  const content = (
                    <>
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-[var(--sm-text-muted)]">{label}</span>
                        <span className="block text-sm font-semibold wrap-anywhere text-[var(--sm-text)]">{name}</span>
                      </span>
                      <span className="sm-numeral shrink-0 text-sm font-semibold text-[var(--sm-text)]">
                        {formatRating(value, copy.notAvailable)}
                      </span>
                    </>
                  );

                  return (
                    <li key={label}>
                      {href ? (
                        <Link
                          href={href}
                          className={`${rowClassName} transition-colors hover:border-[var(--sm-brand-500)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-link)]`}
                        >
                          {content}
                          <ArrowRightOutlined aria-hidden="true" className="shrink-0 text-xs text-[var(--sm-link)]" />
                        </Link>
                      ) : (
                        <div className={rowClassName}>{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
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
