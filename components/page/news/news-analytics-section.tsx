"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Tooltip } from "antd";
import { ReactNode, useState } from "react";

import { ModernChartSurface, type ModernChartOption, type ModernChartScatterSeries } from "@/components/charts/modern-chart-surface";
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

function AnalyticsCardHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
}) {
  return (
    <div>
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#00a3a8]">
        {eyebrow}
      </p>
      <h3 className="mt-2 text-[1.14rem] font-semibold leading-[1.3] tracking-[-0.02em] text-[#0a3940]">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-[44rem] text-sm leading-6 text-[#40686f]">
          {description}
        </p>
      ) : null}
    </div>
  );
}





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
      <div className="flex h-[5.5rem] items-start bg-[linear-gradient(135deg,#19afb5,#159da8)] px-5 py-4 text-white">
        <h4 className="m-0 line-clamp-2 text-[1.08rem] font-medium leading-8 break-words">
          {title}
        </h4>
      </div>
      <div className="flex min-h-[8rem] flex-col justify-between gap-3 bg-[linear-gradient(180deg,#ffffff,#f8fcfc)] px-5 py-4 text-[#264b53]">
        <div className="rounded-[0.9rem] border border-[#dceef0] bg-white/95 px-4 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.04)]">
          <p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[#6d949a]">
            {messages.analytics.averageRatingLabel}
          </p>
          <div className="mt-2 flex items-center gap-2.5">
            <Image
              src={getRatingIconPath(rating)}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0"
              aria-hidden="true"
            />
            <span className="text-[1.05rem] font-semibold text-[#21464e]">
              {rating.toFixed(2)} ({count})
            </span>
          </div>
        </div>
        {experiences.length ? (
          <div>
            <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[#6d949a]">
              {messages.analytics.topExperiencesLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {experiences.map((entry, index) => {
                const name = resolveEntityTitle(entry, `Experience ${index + 1}`);
                const countValue = typeof entry._count === "number" ? entry._count : 0;
                return (
                  <span
                    key={`${name}-${index}`}
                    className="inline-flex items-center border border-[#d7eeee] bg-[#eef7f8] px-2.5 py-1 text-xs text-[#47636a]"
                  >
                    {name} ({countValue})
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-[0.85rem] border border-dashed border-[#d9ecee] bg-[#fbfefe] px-4 py-3 text-xs text-[#7b969b]">
            {messages.analytics.noExperiencesLabel}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid w-[470px] grid-cols-2 overflow-hidden rounded-[var(--sm-radius-md)] border border-[#d5e8ea] bg-white shadow-[0_24px_48px_rgba(15,23,42,0.14)]">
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

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat(getIntlLocale(locale), {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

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
  const toDayOffset = (value: string) => {
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp) || Number.isNaN(firstDate)) {
      return null;
    }
    return Number(((timestamp - firstDate) / 86400000).toFixed(1));
  };

  const averagePrice =
    sorted.reduce((sum, entry) => sum + entry.value, 0) / sorted.length;
  const vendorPalette = [
    "#6f88d8",
    "#9cd67f",
    "#f5c96a",
    "#f07c7e",
    "#67c6e3",
    "#b28ae6",
  ];
  const groupedByVendor = new Map<
    string,
    Array<{ x: number; y: number; entity: EntityRecord }>
  >();

  for (const entry of sorted) {
    const day = toDayOffset(entry.date);
    if (day === null) {
      continue;
    }
    const current = groupedByVendor.get(entry.siteLabel) ?? [];
    current.push({
      x: day,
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
    const prediction = buildPricingPredictionSeries(sorted)
      .map(([date, value]) => {
        const timestamp = Date.parse(date);
        if (Number.isNaN(timestamp) || Number.isNaN(firstDate)) {
          return null;
        }
        return {
          x: Number(((timestamp - firstDate) / 86400000).toFixed(1)),
          y: Number(Number(value).toFixed(2)),
        };
      })
      .filter((point): point is { x: number; y: number } => Boolean(point));
    if (prediction.length) {
      series.push({ id: "Price Prediction", color: "#5aaee0", data: prediction });
    }
  }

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
              value: Number(averagePrice.toFixed(2)),
              label: `${messages.analytics.averageLabel}: $${averagePrice.toFixed(0)}`,
              stroke: "#8b909a",
            },
          ],
        }
      : {}),
  };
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
  const itemName = item ? resolveEntityTitle(item, messages.analytics.itemFallback) : messages.analytics.itemFallback;
  const siteName = site ? resolveEntityTitle(site, messages.analytics.siteFallback) : messages.analytics.siteFallback;
  const itemId = item ? resolveEntityId(item, "") : "";
  const siteId = site ? resolveEntityId(site, "") : "";
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const comparisonOption = buildRatingComparisonOption(itemName, siteName, analytics);
  const comparisonGuidance = getComparisonGuidance(analytics, messages);
  const recentNewsOption = buildRecentNewsOption(analytics.recentSiteNews, locale);
  const pricingOption = buildPricingOption(
    analytics.pricingRecords,
    showAverage,
    showPrediction,
    messages,
  );

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#00a3a8]">
          {messages.analytics.eyebrow}
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-[#0a3940]">
          {messages.analytics.title}
        </h2>
      </div>

      <div className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <AnalyticsCardHeader
            eyebrow={messages.analytics.priceHistoryEyebrow}
            title={
              <>
                {messages.analytics.trackPricingTitle}:{" "}
                {itemId ? (
                  <Link href={`/item-detail/${itemId}`} className="text-[#00a3a8] transition hover:text-[#008f95]">
                    {itemName}
                  </Link>
                ) : (
                  <span className="text-[#00a3a8]">{itemName}</span>
                )}
              </>
            }
            description={messages.analytics.pricingDescription}
          />
          <div className="flex flex-wrap gap-4 text-sm text-[#426970]">
            <Checkbox checked={showAverage} onChange={(event) => setShowAverage(event.target.checked)}>
              {messages.analytics.showAveragePricing}
            </Checkbox>
            <Checkbox
              checked={showPrediction}
              onChange={(event) => setShowPrediction(event.target.checked)}
            >
              {messages.analytics.showPricePrediction}
            </Checkbox>
          </div>
        </div>
        <div className="mt-5">
          <ModernChartSurface
            option={pricingOption}
            height={300}
            emptyMessage={messages.analytics.pricingEmpty}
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

      <div className="grid gap-6 xl:grid-cols-[350px_minmax(0,1fr)] xl:items-stretch">
        <div className="flex h-full flex-col border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
          <AnalyticsCardHeader
            eyebrow={messages.analytics.signalReadEyebrow}
            title={comparisonGuidance.title}
            description={comparisonGuidance.description}
          />
          <div className="mt-5 flex-1">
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
        </div>

        <div className="flex h-full flex-col border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
          <AnalyticsCardHeader
            eyebrow={messages.analytics.sellerActivityEyebrow}
            title={
              <>
                {siteId ? (
                  <Link href={`/site-detail/${siteId}`} className="text-[#00a3a8] transition hover:text-[#008f95]">
                    {messages.analytics.followNewsTitle(siteName)}
                  </Link>
                ) : (
                  <span className="text-[#00a3a8]">{messages.analytics.followNewsTitle(siteName)}</span>
                )}
              </>
            }
            description={messages.analytics.recentDescription}
          />
          <div className="mt-5 flex-1">
            <ModernChartSurface
              option={recentNewsOption}
              height={300}
              emptyMessage={messages.analytics.recentEmpty}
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
