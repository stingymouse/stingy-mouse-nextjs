"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightOutlined, StarFilled } from "@ant-design/icons";
import { Checkbox } from "antd";
import { useState } from "react";

import {
  ModernChartSurface,
  type ModernChartRadialBarOption,
  type ModernChartScatterOption,
  type ModernChartScatterSeries,
} from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  buildPricingScatterOption,
  extractChartPointEntity,
  formatAnalyticsUsd,
} from "@/components/page/shared/analytics-primitives";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getIntlLocale } from "@/i18n/locale";
import {
  EntityRecord,
  NewsAnalyticsBundle,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";
import {
  buildPricingHistoryEntries,
  buildPricingPredictionSeries,
  getComparisonGuidance,
  getNestedEntity,
  readAverageRating,
  type PricingHistoryEntry,
} from "./news-analytics-section.helpers";

type NewsAnalyticsSectionProps = {
  entity: EntityRecord | null;
  analytics: NewsAnalyticsBundle;
};

const MAX_RATING = 5;
const PRICE_PREDICTION_COLOR = "#5aaee0";
const DAY_MS = 86_400_000;

function getNewsHref(record?: EntityRecord | null) {
  const id = record ? resolveEntityId(record, "") : "";
  return id ? `/news-detail/${encodeURIComponent(id)}` : undefined;
}

function startOfDay(timestamp: number) {
  return Math.floor(timestamp / DAY_MS) * DAY_MS;
}

function buildPricingOption(
  entries: PricingHistoryEntry[],
  showAverage: boolean,
  showPrediction: boolean,
  messages: ReturnType<typeof getNewsDetailMessages>,
  locale: string,
  endOfToday: number,
  formatDate: (timestamp: number) => string,
): ModernChartScatterOption | null {
  if (!entries.length) {
    return null;
  }

  const firstDay = startOfDay(Date.parse(entries[0].date));
  const priceFormatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
  });
  const priceTickFormatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
  });

  const averagePrice =
    entries.reduce((sum, entry) => sum + entry.value, 0) / entries.length;
  const vendorPalette = [
    "#00b3b3",
    "#38bdf8",
    "#10b981",
    "#f59e0b",
    "#f87171",
    "#a78bfa",
  ];
  const groupedByVendor = new Map<
    string,
    Array<{ x: number; y: number; entity: EntityRecord }>
  >();

  for (const entry of entries) {
    const current = groupedByVendor.get(entry.siteLabel) ?? [];
    current.push({
      x: startOfDay(Date.parse(entry.date)),
      y: Number(entry.value.toFixed(2)),
      entity: entry.record,
    });
    groupedByVendor.set(entry.siteLabel, current);
  }

  const series: ModernChartScatterSeries[] = Array.from(
    groupedByVendor.entries(),
  ).map(([siteLabel, data], index) => ({
    id: siteLabel,
    color: vendorPalette[index % vendorPalette.length],
    symbol: "circle",
    data,
  }));

  if (showPrediction) {
    const prediction = buildPricingPredictionSeries(entries)
      .map(([date, value]) => ({ x: startOfDay(Date.parse(date)), y: value }))
      .filter(({ x }) => x <= endOfToday);
    if (prediction.length) {
      series.push({
        id: "Price Prediction",
        color: PRICE_PREDICTION_COLOR,
        symbol: "diamond",
        data: prediction,
      });
    }
  }

  return {
    ...buildPricingScatterOption({
      series,
      showAverage,
      averageValue: averagePrice,
      averageLabel: `${messages.analytics.averageLabel}: $${averagePrice.toFixed(0)}`,
      averageStroke: "#8b909a",
    }),
    xTitle: undefined,
    yTitle: undefined,
    xScale: {
      min: firstDay,
      max: endOfToday,
      nice: false,
      tickCount: Math.min(5, Math.ceil((endOfToday - firstDay) / DAY_MS)),
    },
    formatXTick: formatDate,
    formatYTick: (value) => priceTickFormatter.format(value),
    xCrosshair: {
      formatX: formatDate,
      formatY: (value) => priceFormatter.format(value),
    },
  };
}

export function NewsAnalyticsSection({
  entity,
  analytics,
}: NewsAnalyticsSectionProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const intlLocale = getIntlLocale(locale);
  const messages = getNewsDetailMessages(locale);
  const item = getNestedEntity(entity, "Item");
  const site = getNestedEntity(entity, "Site");
  const itemName = item
    ? resolveEntityTitle(item, messages.analytics.itemFallback)
    : messages.analytics.itemFallback;
  const siteName = site
    ? resolveEntityTitle(site, messages.analytics.siteFallback)
    : messages.analytics.siteFallback;
  const itemId = item ? resolveEntityId(item, "") : "";
  const siteId = site ? resolveEntityId(site, "") : "";
  const itemHref = itemId ? `/item-detail/${encodeURIComponent(itemId)}` : null;
  const siteHref = siteId ? `/site-detail/${encodeURIComponent(siteId)}` : null;
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const ratingRows = [
    {
      label: messages.analytics.itemRatingLabel,
      name: itemName,
      value: readAverageRating(analytics.itemStats),
      hasEntity: item !== null,
      color: "var(--sm-accent-ocean)",
      href: itemHref,
    },
    {
      label: messages.analytics.siteRatingLabel,
      name: siteName,
      value: readAverageRating(analytics.siteStats),
      hasEntity: site !== null,
      color: "var(--sm-accent-amber)",
      href: siteHref,
    },
  ];
  const chartRatings = ratingRows.flatMap(({ label, value, hasEntity, color }) =>
    value === null && !hasEntity ? [] : [{ id: label, data: [{ x: label, y: value ?? 0, color }] }],
  );
  const comparisonOption: ModernChartRadialBarOption | null = chartRatings.length > 0
    ? {
        chart: "radial-bar",
        data: chartRatings,
        minValue: 0,
        maxValue: MAX_RATING,
        startAngle: 0,
        endAngle: 270,
      }
    : null;
  const comparisonGuidance = getComparisonGuidance(analytics, messages);
  const now = new Date();
  const endOfToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 1) - 1;
  const { format: formatPricingDate } = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const pricingEntries = buildPricingHistoryEntries(analytics.pricingRecords).filter(
    ({ date }) => Date.parse(date) <= endOfToday,
  );
  const pricingOption = buildPricingOption(
    pricingEntries,
    showAverage,
    showPrediction,
    messages,
    intlLocale,
    endOfToday,
    formatPricingDate,
  );

  const averagePrice = pricingEntries.length
    ? pricingEntries.reduce((sum, entry) => sum + entry.value, 0) / pricingEntries.length
    : null;
  const lowestEntry = pricingEntries.reduce<PricingHistoryEntry | null>(
    (lowest, entry) => lowest === null || entry.value < lowest.value ? entry : lowest,
    null,
  );
  const latestEntry = pricingEntries.at(-1);
  const formatPriceDetail = (entry: PricingHistoryEntry) =>
    messages.analytics.priceRecordDetail(entry.siteLabel, formatPricingDate(Date.parse(entry.date)));

  const handleNewsClick = (params: unknown) => {
    const href = getNewsHref(extractChartPointEntity(params));
    if (href) {
      router.push(href);
    }
  };

  return (
    <section className="space-y-6">
      {averagePrice !== null ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <AnalyticsKpiCard
            label={messages.analytics.averageLabel}
            value={formatAnalyticsUsd(averagePrice)}
            detail={`${pricingEntries.length.toLocaleString()} updates`}
            accent="brand"
          />
          <AnalyticsKpiCard
            label={messages.analytics.lowestRecordedLabel}
            value={lowestEntry ? formatAnalyticsUsd(lowestEntry.value) : "—"}
            detail={lowestEntry ? formatPriceDetail(lowestEntry) : undefined}
            accent="emerald"
            href={getNewsHref(lowestEntry?.record)}
          />
          <AnalyticsKpiCard
            label={messages.analytics.latestPriceLabel}
            value={latestEntry ? formatAnalyticsUsd(latestEntry.value) : "—"}
            detail={latestEntry ? formatPriceDetail(latestEntry) : undefined}
            accent="coral"
            href={getNewsHref(latestEntry?.record)}
          />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AnalyticsChartCard
          eyebrow={messages.analytics.priceHistoryEyebrow}
          title={
            <>
              {messages.analytics.trackPricingTitle}:{" "}
              {itemHref ? (
                <Link
                  href={itemHref}
                  className="text-[var(--sm-link)] transition hover:underline"
                >
                  {itemName}
                </Link>
              ) : (
                <span className="text-[var(--sm-link)]">{itemName}</span>
              )}
            </>
          }
          description={messages.analytics.pricingDescription}
          className="min-w-0"
          controls={
            <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-xs font-medium text-[var(--sm-text-secondary)]">
              <Checkbox
                checked={showAverage}
                onChange={(event) => setShowAverage(event.target.checked)}
              >
                {messages.analytics.showAveragePricing}
              </Checkbox>
              <Checkbox
                checked={showPrediction}
                onChange={(event) => setShowPrediction(event.target.checked)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rotate-45"
                    style={{ backgroundColor: PRICE_PREDICTION_COLOR }}
                  />
                  {messages.analytics.showPricePrediction}
                </span>
              </Checkbox>
            </div>
          }
        >
          <figure>
            <ModernChartSurface
              option={pricingOption}
              height={320}
              emptyMessage={messages.analytics.pricingEmpty}
              onPointClick={handleNewsClick}
            />
            {pricingOption ? (
              <figcaption
                className={`relative text-center text-xs font-semibold text-[var(--sm-text-muted)] ${
                  pricingOption.data.length > 1 ? "-mt-4" : "mt-1"
                }`}
              >
                {messages.analytics.priceHistoryThroughToday(formatPricingDate(endOfToday))}
              </figcaption>
            ) : null}
          </figure>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={messages.analytics.signalReadEyebrow}
          title={comparisonGuidance.title}
          description={comparisonGuidance.description}
          className="min-w-0"
        >
          <div className="flex flex-1 flex-col justify-center gap-3">
            {comparisonOption ? (
              <div aria-hidden="true">
                <ModernChartSurface
                  option={comparisonOption}
                  height={232}
                  emptyMessage={messages.analytics.comparisonEmpty}
                />
              </div>
            ) : (
              <ModernChartSurface
                option={null}
                height={180}
                emptyMessage={messages.analytics.comparisonEmpty}
              />
            )}
            <ul className="space-y-2">
              {ratingRows.map(({ label, name, value, color, href }) => {
                const rowClassName = "flex min-w-0 items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5";
                const content = (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-[var(--sm-text-muted)]">{label}</span>
                      <span className="block text-sm font-semibold wrap-anywhere text-[var(--sm-text)]">{name}</span>
                    </span>
                    <span className="sm-numeral shrink-0 text-sm font-semibold text-[var(--sm-text)]">
                      {value === null
                        ? messages.page.noMetricValue
                        : `${value === 0 ? "0" : value.toFixed(2)} / ${MAX_RATING}`}
                    </span>
                    {value !== null ? (
                      <StarFilled aria-hidden="true" className="text-xs text-[var(--sm-accent-amber)]" />
                    ) : null}
                    {href ? (
                      <ArrowRightOutlined aria-hidden="true" className="shrink-0 text-xs text-[var(--sm-link)]" />
                    ) : null}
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
                      </Link>
                    ) : (
                      <div className={rowClassName}>{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </AnalyticsChartCard>
      </div>
    </section>
  );
}
