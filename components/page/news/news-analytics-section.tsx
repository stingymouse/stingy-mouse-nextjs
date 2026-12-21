"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Tooltip } from "antd";
import { useState } from "react";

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
  buildRecentNewsPoints,
  getComparisonGuidance,
  getNestedEntity,
  getRatingIconPath,
  readAverageRating,
  readRatingCount,
  readTopExperiences,
} from "./news-analytics-section.helpers";

type NewsAnalyticsSectionProps = {
  entity: EntityRecord | null;
  analytics: NewsAnalyticsBundle;
};

function buildRatingComparisonOption(
  itemName: string,
  siteName: string,
  analytics: NewsAnalyticsBundle,
): ModernChartOption | null {
  const itemRating = readAverageRating(analytics.itemStats);
  const siteRating = readAverageRating(analytics.siteStats);

  if (!itemRating && !siteRating) {
    return null;
  }

  return {
    chart: "gauge",
    min: 0,
    max: 5,
    data: [
      { value: Number((itemRating ?? 0).toFixed(2)), label: itemName },
      { value: Number((siteRating ?? 0).toFixed(2)), label: siteName },
    ],
  };
}

function ComparisonTooltipCard({
  itemName,
  siteName,
  analytics,
  messages,
}: {
  itemName: string;
  siteName: string;
  analytics: NewsAnalyticsBundle;
  messages: ReturnType<typeof getNewsDetailMessages>;
}) {
  const itemRating = readAverageRating(analytics.itemStats) ?? 0;
  const siteRating = readAverageRating(analytics.siteStats) ?? 0;
  const itemCount = readRatingCount(analytics.itemStats);
  const siteCount = readRatingCount(analytics.siteStats);
  const itemExperiences = readTopExperiences(analytics.itemStats).slice(0, 5);
  const siteExperiences = readTopExperiences(analytics.siteStats, "site_top_exps").slice(0, 5);

  const renderColumn = (
    title: string,
    rating: number,
    count: number,
    experiences: EntityRecord[],
  ) => (
    <div className="grid min-w-0 grid-rows-[auto_1fr]">
      <div
        className="flex h-[5rem] items-start px-4 py-3.5 text-white"
        style={{ background: "var(--sm-cta-bg)" }}
      >
        <h4 className="m-0 line-clamp-2 text-sm font-semibold leading-6 break-words">
          {title}
        </h4>
      </div>
      <div className="flex min-h-[8rem] flex-col justify-between gap-3 bg-[var(--sm-surface)] px-4 py-4 text-[var(--sm-text)]">
        <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
          <p className="m-0 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
            {messages.analytics.averageRatingLabel}
          </p>
          <div className="mt-2 flex items-center gap-2.5">
            <Image
              src={getRatingIconPath(rating)}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0"
              aria-hidden="true"
            />
            <span className="sm-numeral text-sm font-bold text-[var(--sm-text)]">
              {rating.toFixed(2)} ({count})
            </span>
          </div>
        </div>
        {experiences.length ? (
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.analytics.topExperiencesLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {experiences.map((entry, index) => {
                const name = resolveEntityTitle(entry, `Experience ${index + 1}`);
                const countValue = typeof entry._count === "number" ? entry._count : 0;
                return (
                  <span
                    key={`${name}-${index}`}
                    className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--sm-text-secondary)]"
                  >
                    {name} ({countValue})
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5 text-xs text-[var(--sm-text-muted)]">
            {messages.analytics.noExperiencesLabel}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid w-[min(470px,calc(100vw-2rem))] grid-cols-2 divide-x divide-[var(--sm-border)] overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface)] shadow-xl">
      {renderColumn(itemName, itemRating, itemCount, itemExperiences)}
      {renderColumn(siteName, siteRating, siteCount, siteExperiences)}
    </div>
  );
}

function buildRecentNewsOption(
  records: EntityRecord[],
  locale: string,
): ModernChartOption | null {
  const points = buildRecentNewsPoints(records);

  if (!points.length) {
    return null;
  }

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(getIntlLocale(locale), {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));

  return {
    chart: "bar",
    indexBy: "label",
    keys: ["rating"],
    yTitle: "Rating",
    data: points.map((entry) => ({
      label: formatDate(entry.label),
      rating: entry.value,
      entity: entry.entity,
    })),
  };
}

function buildPricingOption(
  records: EntityRecord[],
  showAverage: boolean,
  showPrediction: boolean,
  messages: ReturnType<typeof getNewsDetailMessages>,
): ModernChartOption | null {
  const sorted = buildPricingHistoryEntries(records);

  if (!sorted.length) {
    return null;
  }

  const firstDate = Date.parse(sorted[0].date);
  const toDayOffset = (value: string) =>
    Number(((Date.parse(value) - firstDate) / 86400000).toFixed(1));

  const averagePrice =
    sorted.reduce((sum, entry) => sum + entry.value, 0) / sorted.length;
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

  for (const entry of sorted) {
    const current = groupedByVendor.get(entry.siteLabel) ?? [];
    current.push({
      x: toDayOffset(entry.date),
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
    data,
  }));

  if (showPrediction) {
    const prediction = buildPricingPredictionSeries(sorted).map(([date, value]) => ({
      x: toDayOffset(date),
      y: Number(Number(value).toFixed(2)),
    }));
    if (prediction.length) {
      series.push({ id: "Price Prediction", color: "#5aaee0", data: prediction });
    }
  }

  return buildPricingScatterOption({
    series,
    showAverage,
    averageValue: averagePrice,
    averageLabel: `${messages.analytics.averageLabel}: $${averagePrice.toFixed(0)}`,
    averageStroke: "#8b909a",
  });
}

export function NewsAnalyticsSection({
  entity,
  analytics,
}: NewsAnalyticsSectionProps) {
  const router = useRouter();
  const { locale } = useLocale();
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
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const comparisonOption = buildRatingComparisonOption(itemName, siteName, analytics);
  const comparisonGuidance = getComparisonGuidance(analytics, messages);
  const recentNewsOption = buildRecentNewsOption(analytics.recentSiteNews, locale);
  const pricingEntries = buildPricingHistoryEntries(analytics.pricingRecords);
  const pricingOption = buildPricingOption(
    analytics.pricingRecords,
    showAverage,
    showPrediction,
    messages,
  );

  const averagePrice = pricingEntries.length
    ? pricingEntries.reduce((sum, entry) => sum + entry.value, 0) / pricingEntries.length
    : null;
  const lowestPrice = pricingEntries.length
    ? Math.min(...pricingEntries.map((entry) => entry.value))
    : null;
  const itemRating = readAverageRating(analytics.itemStats);
  const siteRating = readAverageRating(analytics.siteStats);
  const showKpiStrip =
    averagePrice !== null || itemRating !== null || siteRating !== null;

  const handleNewsClick = (params: unknown) => {
    const target = extractChartPointEntity(params);
    if (target) {
      router.push(`/news-detail/${resolveEntityId(target)}`);
    }
  };

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow={messages.analytics.eyebrow}
        title={messages.analytics.title}
      />

      {showKpiStrip ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnalyticsKpiCard
            label={messages.analytics.averageLabel}
            value={averagePrice !== null ? formatAnalyticsUsd(averagePrice) : "—"}
            detail={`${pricingEntries.length.toLocaleString()} updates`}
            accent="brand"
          />
          <AnalyticsKpiCard
            label="Lowest Recorded"
            value={lowestPrice !== null ? formatAnalyticsUsd(lowestPrice) : "—"}
            detail={messages.analytics.priceHistoryEyebrow}
            accent="emerald"
          />
          <AnalyticsKpiCard
            label={messages.analytics.itemFallback}
            value={itemRating !== null ? `${itemRating.toFixed(2)} / 5` : "—"}
            detail={`${readRatingCount(analytics.itemStats).toLocaleString()} ratings`}
            accent="ocean"
          />
          <AnalyticsKpiCard
            label={messages.analytics.siteFallback}
            value={siteRating !== null ? `${siteRating.toFixed(2)} / 5` : "—"}
            detail={`${readRatingCount(analytics.siteStats).toLocaleString()} ratings`}
            accent="amber"
          />
        </div>
      ) : null}

      <AnalyticsChartCard
        eyebrow={messages.analytics.priceHistoryEyebrow}
        title={
          <>
            {messages.analytics.trackPricingTitle}:{" "}
            {itemId ? (
              <Link
                href={`/item-detail/${itemId}`}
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
              {messages.analytics.showPricePrediction}
            </Checkbox>
          </div>
        }
      >
        <ModernChartSurface
          option={pricingOption}
          height={320}
          emptyMessage={messages.analytics.pricingEmpty}
          onPointClick={handleNewsClick}
        />
      </AnalyticsChartCard>

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={messages.analytics.signalReadEyebrow}
          title={comparisonGuidance.title}
          description={comparisonGuidance.description}
          className="h-full"
        >
          <div className="flex-1">
            {comparisonOption ? (
              <Tooltip
                title={
                  <ComparisonTooltipCard
                    itemName={itemName}
                    siteName={siteName}
                    analytics={analytics}
                    messages={messages}
                  />
                }
                arrow={false}
                placement="top"
                color="transparent"
                styles={{ container: { padding: 0, boxShadow: "none" } }}
              >
                <div>
                  <ModernChartSurface
                    option={comparisonOption}
                    height={300}
                    emptyMessage={messages.analytics.comparisonEmpty}
                  />
                </div>
              </Tooltip>
            ) : (
              <ModernChartSurface
                option={comparisonOption}
                height={300}
                emptyMessage={messages.analytics.comparisonEmpty}
              />
            )}
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={messages.analytics.sellerActivityEyebrow}
          title={
            siteId ? (
              <Link
                href={`/site-detail/${siteId}`}
                className="text-[var(--sm-link)] transition hover:underline"
              >
                {messages.analytics.followNewsTitle(siteName)}
              </Link>
            ) : (
              <span className="text-[var(--sm-link)]">
                {messages.analytics.followNewsTitle(siteName)}
              </span>
            )
          }
          description={messages.analytics.recentDescription}
          className="h-full"
        >
          <div className="flex-1">
            <ModernChartSurface
              option={recentNewsOption}
              height={300}
              emptyMessage={messages.analytics.recentEmpty}
              onPointClick={handleNewsClick}
            />
          </div>
        </AnalyticsChartCard>
      </div>
    </section>
  );
}
