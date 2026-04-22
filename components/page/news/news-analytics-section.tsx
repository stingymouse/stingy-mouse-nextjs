"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox } from "antd";
import { useState } from "react";
import regression from "regression";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { newsDetailEn } from "@/i18n/en/news-detail";
import {
  LegacyEntity,
  NewsAnalyticsBundle,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type NewsAnalyticsSectionProps = {
  entity: LegacyEntity | null;
  analytics: NewsAnalyticsBundle;
};

function getNestedEntity(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readAverageRating(stats: Record<string, unknown> | null) {
  const root =
    stats && typeof stats.site_avg_rating === "object" && stats.site_avg_rating
      ? (stats.site_avg_rating as Record<string, unknown>)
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
  siteName: string,
  analytics: NewsAnalyticsBundle,
) {
  const itemRating = readAverageRating(analytics.itemStats);
  const siteRating = readAverageRating(analytics.siteStats);
  const values = [
    { name: itemName, value: itemRating ?? 0 },
    { name: siteName, value: siteRating ?? 0 },
  ];

  if (!itemRating && !siteRating) {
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
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    series: [
      {
        type: "bar",
        data: values.map((entry) => entry.value),
        barWidth: 28,
        itemStyle: {
          color: (params: { dataIndex: number }) =>
            params.dataIndex === 0 ? "#00989b" : "#7bc6c5",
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

function buildRecentNewsOption(records: LegacyEntity[]) {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "updated_at", "created_at");
      const ratingValue =
        record.rating && typeof record.rating === "object"
          ? readAverageRating(record.rating as Record<string, unknown>)
          : null;
      return {
        label: date
          ? new Date(date).toLocaleDateString("en-US")
          : newsDetailEn.analytics.unknownDate,
        value: ratingValue ?? 0,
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
    const points = sorted.map((entry) => [
      (Date.parse(entry.date ?? "") - firstDate) / 86400000,
      entry.value,
    ]) as Array<[number, number]>;

    const expResult = regression.exponential(points);
    const logResult = regression.logarithmic(points);
    const model = logResult.r2 >= expResult.r2 ? logResult : expResult;
    const spanDays = Math.max(points[points.length - 1][0], 1);
    const predictionDays = Array.from({ length: 8 }, (_, index) =>
      (spanDays / 7) * index,
    );

    prediction = predictionDays.map((day) => {
      const predictionDate = new Date(firstDate + day * 86400000);
      const predictedValue = model.predict(day)[1];
      return [
        predictionDate.toISOString(),
        Number(Math.max(predictedValue, 0).toFixed(2)),
      ];
    });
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
                label: { color: "#c2410c", formatter: newsDetailEn.analytics.averageLabel },
                data: [{ type: "average", name: newsDetailEn.analytics.averageLabel }],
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

export function NewsAnalyticsSection({
  entity,
  analytics,
}: NewsAnalyticsSectionProps) {
  const router = useRouter();
  const item = getNestedEntity(entity, "Item");
  const site = getNestedEntity(entity, "Site");
  const itemName = item ? resolveEntityTitle(item, newsDetailEn.analytics.itemFallback) : newsDetailEn.analytics.itemFallback;
  const siteName = site ? resolveEntityTitle(site, newsDetailEn.analytics.siteFallback) : newsDetailEn.analytics.siteFallback;
  const itemId = item ? resolveEntityId(item, "") : "";
  const siteId = site ? resolveEntityId(site, "") : "";
  const [showAverage, setShowAverage] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  const comparisonOption = buildRatingComparisonOption(itemName, siteName, analytics);
  const recentNewsOption = buildRecentNewsOption(analytics.recentSiteNews);
  const pricingOption = buildPricingOption(
    analytics.pricingRecords,
    showAverage,
    showPrediction,
  );

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#00a3a8]">
            {newsDetailEn.analytics.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-[#0a3940]">
            {newsDetailEn.analytics.title}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-sm text-[#4b7379]">
          {itemId ? <Link className="transition hover:text-[#00a3a8]" href={`/item-detail/${itemId}`}>{itemName}</Link> : null}
          {siteId ? <Link className="transition hover:text-[#00a3a8]" href={`/site-detail/${siteId}`}>{siteName}</Link> : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <div className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
            <h3 className="text-lg font-semibold text-[#0a3940]">
              {newsDetailEn.analytics.comparisonTitle}
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#40686f]">
              {newsDetailEn.analytics.comparisonDescription}
            </p>
            <div className="mt-5">
              <EChartsSurface
                option={comparisonOption}
                height={240}
                emptyMessage={newsDetailEn.analytics.comparisonEmpty}
              />
            </div>
          </div>

          <div className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
            <h3 className="text-lg font-semibold text-[#0a3940]">
              {newsDetailEn.analytics.recentTitle}
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#40686f]">
              {newsDetailEn.analytics.recentDescription}
            </p>
            <div className="mt-5">
              <EChartsSurface
                option={recentNewsOption}
                height={280}
                emptyMessage={newsDetailEn.analytics.recentEmpty}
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

        <div className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.08)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#0a3940]">{newsDetailEn.analytics.pricingTitle}</h3>
              <p className="mt-2 text-sm leading-6 text-[#40686f]">
                {newsDetailEn.analytics.pricingDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-[#426970]">
              <Checkbox checked={showAverage} onChange={(event) => setShowAverage(event.target.checked)}>
                {newsDetailEn.analytics.showAveragePricing}
              </Checkbox>
              <Checkbox
                checked={showPrediction}
                onChange={(event) => setShowPrediction(event.target.checked)}
              >
                {newsDetailEn.analytics.showPricePrediction}
              </Checkbox>
            </div>
          </div>
          <div className="mt-5">
            <EChartsSurface
              option={pricingOption}
              height={620}
              emptyMessage={newsDetailEn.analytics.pricingEmpty}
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
