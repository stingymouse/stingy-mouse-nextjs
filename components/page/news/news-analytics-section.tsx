"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Tooltip } from "antd";
import { ReactNode, useState } from "react";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { renderEntityPricingTooltipCard } from "@/components/page/shared/entity-pricing-tooltip-card";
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
  formatCurrency,
  getComparisonGuidance,
  getNestedEntity,
  getRatingIconPath,
  readAverageRating,
  readConditionLabel,
  readDateValue,
  readNumberValue,
  readRatingCount,
  readSiteLabel,
  readTopExperiences,
  resolveEntityTitleOrFallback,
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

function buildPricingTooltip(itemName: string, record: EntityRecord, locale: string, unknownDateLabel: string) {
  const siteLabel = readSiteLabel(record);
  const title = typeof record.title === "string" ? record.title : itemName;
  const subtitle = `${siteLabel} - ${itemName}`;
  const ratingValue =
    record.rating && typeof record.rating === "object"
      ? readAverageRating(record.rating as Record<string, unknown>) ?? 0
      : 0;
  const ratingCount =
    record.rating && typeof record.rating === "object"
      ? readRatingCount(record.rating as Record<string, unknown>)
      : 0;
  const conditionLabel = readConditionLabel(record);
  const price = readNumberValue(record, "price");
  const shipping = readNumberValue(record, "shipping");
  const incentive = readNumberValue(record, "incentive_amount");
  const total = price + shipping - incentive;
  const date = readDateValue(record, "start_time", "created_at");
  const dateLabel = date
    ? new Intl.DateTimeFormat(getIntlLocale(locale), {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(date))
    : unknownDateLabel;

  return renderEntityPricingTooltipCard({
    title: `[${siteLabel}] - ${title}`,
    subtitle,
    ratingIconPath: getRatingIconPath(ratingValue),
    ratingValue: ratingValue.toFixed(0),
    ratingCount,
    conditionLabel,
    priceLabel: formatCurrency(price),
    shippingLabel: formatCurrency(shipping),
    incentiveLabel: formatCurrency(-incentive),
    totalLabel: formatCurrency(total),
    dateLabel,
  });
}

function buildRecentNewsTooltip(record: EntityRecord, fallbackItemName: string, locale: string, unknownDateLabel: string) {
  const item =
    typeof record.Item === "object" && record.Item ? (record.Item as EntityRecord) : null;
  const nextItemName = resolveEntityTitleOrFallback(item, fallbackItemName);
  return buildPricingTooltip(nextItemName, record, locale, unknownDateLabel);
}

function buildRatingComparisonOption(
  itemName: string,
  siteName: string,
  analytics: NewsAnalyticsBundle,
) {
  const itemRating = readAverageRating(analytics.itemStats);
  const siteRating = readAverageRating(analytics.siteStats);
  const itemCount = readRatingCount(analytics.itemStats);
  const siteCount = readRatingCount(analytics.siteStats);

  if (!itemRating && !siteRating) {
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
                image: "/assets/theme-mouse/score/c4.svg",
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
            value: siteRating ?? 0,
            name: siteName,
            title: {
              offsetCenter: ["0%", "16%"],
            },
            detail: {
              offsetCenter: ["0%", "34%"],
              formatter: `{ratingIcon|} ${(siteRating ?? 0).toFixed(2)} (${siteCount})`,
            },
          },
        ],
      },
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

function buildRecentNewsOption(records: EntityRecord[], fallbackItemName: string, locale: string, unknownDateLabel: string) {
  const points = buildRecentNewsPoints(records, unknownDateLabel);

  if (!points.length) {
    return null;
  }

  return {
    grid: { top: 18, right: 18, bottom: 48, left: 62 },
    tooltip: {
      trigger: "item",
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      formatter: (params: { data?: { entity?: EntityRecord } }) => {
        const entity =
          params.data &&
          typeof params.data === "object" &&
          "entity" in params.data
            ? params.data.entity
            : null;

        return entity ? buildRecentNewsTooltip(entity, fallbackItemName, locale, unknownDateLabel) : "";
      },
    },
    xAxis: {
      type: "category",
      data: points.map((entry) => entry.label),
      axisLabel: {
        color: "#64748b",
        rotate: 20,
        width: 140,
        overflow: "truncate",
        formatter: (value: string) =>
          new Intl.DateTimeFormat(getIntlLocale(locale), {
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(new Date(value)),
      },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 5,
      interval: 1,
      axisLabel: {
        formatter: (value: number) => {
          if (value === 1) return "{Rating1|}";
          if (value === 2) return "{Rating2|}";
          if (value === 3) return "{Rating3|}";
          if (value === 4) return "{Rating4|}";
          if (value === 5) return "{Rating5|}";
          return "";
        },
        rich: {
          Rating1: {
            width: 42,
            height: 42,
            align: "left",
            backgroundColor: { image: "/assets/theme-mouse/score/c1.svg" },
          },
          Rating2: {
            width: 42,
            height: 42,
            align: "left",
            backgroundColor: { image: "/assets/theme-mouse/score/c2.svg" },
          },
          Rating3: {
            width: 42,
            height: 42,
            align: "left",
            backgroundColor: { image: "/assets/theme-mouse/score/c3.svg" },
          },
          Rating4: {
            width: 42,
            height: 42,
            align: "left",
            backgroundColor: { image: "/assets/theme-mouse/score/c4.svg" },
          },
          Rating5: {
            width: 42,
            height: 42,
            align: "left",
            backgroundColor: { image: "/assets/theme-mouse/score/c5.svg" },
          },
        },
      },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    series: [
      {
        type: "bar",
        data: points.map((entry) => ({
          value: 5,
          label: entry.label,
          entity: entry.entity,
        })),
        barGap: "-100%",
        itemStyle: { color: "rgba(92,120,214,0.001)" },
        emphasis: {
          itemStyle: { color: "rgba(92,120,214,0.04)" },
        },
        z: 1,
      },
      {
        type: "bar",
        showBackground: true,
        data: points.map((entry) => ({
          value: entry.value,
          label: entry.label,
          entity: entry.entity,
        })),
        backgroundStyle: { color: "rgba(180, 180, 180, 0.2)" },
        itemStyle: { color: "#5c78d6" },
        label: {
          show: true,
          rotate: 90,
          width: 200,
          overflow: "truncate",
          position: "insideBottom",
          align: "left",
          verticalAlign: "middle",
          fontSize: 14,
          distance: 15,
          color: "#e7edff",
          textBorderColor: "#4f69c2",
          textBorderWidth: 2,
          formatter: (params: { data?: { entity?: EntityRecord } }) => {
            const entity =
              params.data &&
              typeof params.data === "object" &&
              "entity" in params.data
                ? params.data.entity
                : null;
            const item =
              entity && typeof entity.Item === "object" && entity.Item
                ? (entity.Item as EntityRecord)
                : null;
            return resolveEntityTitleOrFallback(item, fallbackItemName);
          },
        },
        z: 2,
      },
    ],
  };
}

function buildPricingOption(
  itemName: string,
  records: EntityRecord[],
  showAverage: boolean,
  showPrediction: boolean,
  locale: string,
  unknownDateLabel: string,
  messages: ReturnType<typeof getNewsDetailMessages>,
) {
  const sorted = buildPricingHistoryEntries(records);

  if (!sorted.length) {
    return null;
  }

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
    Array<{ value: [string | null, number]; entity: EntityRecord }>
  >();

  for (const entry of sorted) {
    const current = groupedByVendor.get(entry.siteLabel) ?? [];
    current.push({
      value: [entry.date, Number(entry.value.toFixed(2))],
      entity: entry.record,
    });
    groupedByVendor.set(entry.siteLabel, current);
  }

  const prediction = showPrediction ? buildPricingPredictionSeries(sorted) : [];

  const vendorSeries = Array.from(groupedByVendor.entries()).map(([siteLabel, data], index) => ({
    name: siteLabel,
    type: "scatter" as const,
    symbolSize: 14,
    data,
    itemStyle: { color: vendorPalette[index % vendorPalette.length] },
  }));

  return {
    grid: { top: 18, right: 36, bottom: 64, left: 58 },
    legend: {
      bottom: 8,
      icon: "circle",
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: "#475569" },
    },
    tooltip: {
      trigger: "item",
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      formatter: (params: { data?: { entity?: EntityRecord }; seriesType?: string }) => {
        if (
          params.seriesType !== "scatter" ||
          !params.data ||
          typeof params.data !== "object" ||
          !("entity" in params.data) ||
          !params.data.entity
        ) {
          return "";
        }

        return buildPricingTooltip(itemName, params.data.entity, locale, unknownDateLabel);
      },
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
      ...vendorSeries,
      ...(showAverage
        ? [
            {
              name: messages.analytics.averageLabel,
              type: "line" as const,
              data: [] as Array<[string, number]>,
              symbol: "none",
              lineStyle: { opacity: 0 },
              emphasis: { disabled: true },
              tooltip: { show: false },
              markLine: {
                silent: true,
                symbol: ["none", "none"],
                lineStyle: { color: "#8b909a", type: "dashed", width: 1.5 },
                label: {
                  show: true,
                  color: "#4b5563",
                  position: "insideEndTop",
                  formatter: `${messages.analytics.averageLabel}: $${averagePrice.toFixed(0)}`,
                },
                data: [{ yAxis: Number(averagePrice.toFixed(2)) }],
              },
            },
          ]
        : []),
      ...(prediction.length
        ? [
            {
              name: "Price Prediction",
              type: "line",
              data: prediction,
              smooth: true,
              symbol: "none",
              lineStyle: { color: "#5aaee0", width: 2, type: "dashed" },
            },
          ]
        : []),
    ],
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
  const recentNewsOption = buildRecentNewsOption(analytics.recentSiteNews, itemName, locale, messages.analytics.unknownDate);
  const pricingOption = buildPricingOption(
    itemName,
    analytics.pricingRecords,
    showAverage,
    showPrediction,
    locale,
    messages.analytics.unknownDate,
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
          <EChartsSurface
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
                  <EChartsSurface
                    option={comparisonOption}
                    height={300}
                    emptyMessage={messages.analytics.comparisonEmpty}
                  />
                </div>
              </Tooltip>
            ) : (
              <EChartsSurface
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
            <EChartsSurface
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
