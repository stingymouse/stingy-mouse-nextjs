"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ModernChartSurface,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
  extractChartPointEntity,
  formatAnalyticsUsd,
} from "@/components/page/shared/analytics-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { RatingSignalChart } from "@/components/page/shared/rating-signal-chart";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getIntlLocale } from "@/i18n/locale";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
} from "@/lib/stingy-mouse-api";

type SiteAnalyticsSectionProps = {
  title: string;
  stats: StatsRecord | null;
  countData: EntityRecord | null;
  ratingRecords: EntityRecord[];
  scoreGroup: StatsRecord | null;
  analyticsExperiences: EntityExperienceBundle | null;
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readObject(source: Record<string, unknown> | null, key: string) {
  if (!source) {
    return null;
  }

  const value = source[key];
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readAverageRating(source: Record<string, unknown> | null, key: string) {
  const root = readObject(source, key);
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readScoreGroupAverage(scoreGroup: StatsRecord | null) {
  const avg = readObject(scoreGroup, "avg");
  const avgValue = avg ? readObject(avg, "_avg") : null;
  const rating = avgValue ? readNumber(avgValue.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readScoreGroupCount(scoreGroup: StatsRecord | null) {
  const avg = readObject(scoreGroup, "avg");
  return avg ? readNumber(avg._count) ?? 0 : 0;
}

function readExperienceCount(entry: EntityRecord) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
    if ("_all" in countValue) {
      return readNumber((countValue as { _all?: unknown })._all) ?? 0;
    }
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

function readRatingValue(entity: EntityRecord) {
  if (typeof entity.rating !== "object" || !entity.rating) {
    return null;
  }

  const avg = readObject(entity.rating as Record<string, unknown>, "_avg");
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readRatingCount(entity: EntityRecord) {
  if (typeof entity.rating !== "object" || !entity.rating) {
    return 0;
  }

  return readNumber((entity.rating as { _count?: unknown })._count) ?? 0;
}

function getScoreIcon(value: number) {
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

type SiteAnalyticsCopy = ReturnType<typeof getEntityDetailMessages>["siteAnalytics"];

const RATING_DISTRIBUTION_COLORS: Record<string, string> = {
  "1": "#ebf9f9",
  "2": "#a7e5e5",
  "3": "#3dc5c5",
  "4": "#00989b",
  "5": "#00606b",
};

function buildRatingDistributionOption(
  scoreGroup: StatsRecord | null,
  title: string,
  copy: SiteAnalyticsCopy,
): ModernChartOption | null {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  if (!groups.length) {
    return null;
  }

  const data = groups
    .map((entry) => {
      const score = String((readNumber(entry.rating) ?? 0) / 2);
      return {
        id: `score-${score}`,
        label: score,
        value: readNumber(entry._count) ?? 0,
        color: RATING_DISTRIBUTION_COLORS[score] ?? "#94a3b8",
      };
    })
    .filter((entry) => entry.value > 0);

  if (!data.length) {
    return null;
  }

  return {
    chart: "pie",
    innerRadius: 0.36,
    title: formatMessage(copy.distributionChartTitle, { title }),
    data,
  };
}

const DAY_MS = 86_400_000;

function startOfDay(timestamp: number) {
  return Math.floor(timestamp / DAY_MS) * DAY_MS;
}

function buildTimeScatterOption(
  records: EntityRecord[],
  copy: SiteAnalyticsCopy,
  formatDate: (timestamp: number) => string,
): ModernChartOption | null {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "updated_at", "created_at");
      const rating = readRatingValue(record);
      if (!date || rating === null) {
        return null;
      }

      const parsed = Date.parse(date);
      if (!Number.isFinite(parsed)) {
        return null;
      }

      const timestamp = startOfDay(parsed);

      return {
        x: timestamp,
        y: rating,
        label: typeof record.title === "string" ? record.title : copy.newsFallback,
        entity: record,
      };
    })
    .filter(
      (point): point is { x: number; y: number; label: string; entity: EntityRecord } =>
        Boolean(point),
    )
    .sort((left, right) => left.x - right.x);

  if (!points.length) {
    return null;
  }

  const minX = points[0].x;
  const maxX = points[points.length - 1].x;
  const isSingleDay = minX === maxX;
  const scaleMin = isSingleDay ? minX - DAY_MS : minX;
  const scaleMax = isSingleDay ? maxX + DAY_MS : maxX;
  const tickCount = isSingleDay
    ? 3
    : Math.min(5, Math.max(2, Math.ceil((scaleMax - scaleMin) / DAY_MS) + 1));

  return {
    chart: "scatter",
    title: copy.timelineChartTitle,
    xScale: {
      min: scaleMin,
      max: scaleMax,
      nice: false,
      tickCount,
    },
    formatXTick: formatDate,
    formatYTick: (value) => `${Number(value.toFixed(1))}`,
    xCrosshair: {
      formatX: formatDate,
      formatY: (value) => `${value.toFixed(2)} / 5`,
    },
    data: [{ id: copy.timelineSeries, color: "#00b3b3", data: points }],
  };
}

function buildExperienceRadarOption(
  experiences: EntityExperienceBundle | null,
  copy: SiteAnalyticsCopy,
): ModernChartOption | null {
  const keywords = Array.isArray(experiences?.all) ? experiences.all.slice(0, 8) : [];
  if (!keywords.length) {
    return null;
  }

  return {
    chart: "radar",
    title: copy.communityTagsChartTitle,
    indexBy: "metric",
    keys: ["count"],
    data: keywords.map((entry) => ({
      metric: typeof entry.name === "string" ? entry.name : copy.experienceFallback,
      count: readExperienceCount(entry),
    })),
  };
}

function buildSiteVsNewsExperienceOption(
  stats: StatsRecord | null,
  copy: SiteAnalyticsCopy,
): ModernChartOption | null {
  const siteExperiences = Array.isArray(stats?.site_top_exps) ? stats.site_top_exps : [];
  const newsExperiences = Array.isArray(stats?.site_news_top_exps)
    ? stats.site_news_top_exps
    : [];

  const labels = Array.from(
    new Set(
      [...siteExperiences, ...newsExperiences]
        .map((entry) => (typeof entry.name === "string" ? entry.name : null))
        .filter((value): value is string => Boolean(value)),
    ),
  ).slice(0, 8);

  if (!labels.length) {
    return null;
  }

  const storeKey = copy.sentimentStoreKey;
  const dealsKey = copy.sentimentDealsKey;

  return {
    chart: "bar",
    indexBy: "label",
    keys: [storeKey, dealsKey],
    groupMode: "grouped",
    data: labels.map((label) => {
      const storeEntry = siteExperiences.find((entry) => entry.name === label);
      const dealEntry = newsExperiences.find((entry) => entry.name === label);
      return {
        label,
        [storeKey]: storeEntry ? readExperienceCount(storeEntry) : 0,
        [dealsKey]: dealEntry ? readExperienceCount(dealEntry) : 0,
      };
    }),
  };
}

function buildInterestVsFeedbackOption(
  records: EntityRecord[],
  copy: SiteAnalyticsCopy,
): ModernChartOption | null {
  const points = records
    .map((record) => {
      const ratingCount = readRatingCount(record);
      const views = readNumber(record.page_view) ?? 0;

      return {
        x: ratingCount,
        y: views,
        label: typeof record.title === "string" ? record.title : copy.newsFallback,
        entity: record,
      };
    })
    .filter((point) => point.x > 0 || point.y > 0);

  if (!points.length) {
    return null;
  }

  return {
    chart: "scatter",
    title: copy.engagementChartTitle,
    xTitle: copy.engagementXAxis,
    yTitle: copy.engagementYAxis,
    data: [{ id: copy.engagementSeries, color: "#38bdf8", data: points }],
  };
}

function buildScoreRows(scoreGroup: StatsRecord | null) {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  return [5, 4, 3, 2, 1].map((value) => ({
    value,
    count:
      readNumber(
        groups.find((entry) => (readNumber(entry.rating) ?? 0) / 2 === value)?._count,
      ) ?? 0,
  }));
}

function buildDealPricingSummary(records: EntityRecord[]) {
  const prices = records
    .map((record) => {
      const price = readNumber(record.price);
      if (price === null || price < 0) {
        return null;
      }
      return (
        price +
        (readNumber(record.shipping) ?? 0) -
        (readNumber(record.incentive_amount) ?? 0)
      );
    })
    .filter((value): value is number => value !== null && Number.isFinite(value));

  if (!prices.length) {
    return null;
  }

  const average = prices.reduce((sum, value) => sum + value, 0) / prices.length;
  const lowest = Math.min(...prices);
  return { average, lowest, count: prices.length };
}

export function SiteAnalyticsSection({
  title,
  stats,
  countData,
  ratingRecords,
  scoreGroup,
  analyticsExperiences,
}: SiteAnalyticsSectionProps) {
  const router = useRouter();
  const locale = useLocaleOrDefault();
  const intlLocale = getIntlLocale(locale);
  const copy = getEntityDetailMessages(locale).siteAnalytics;
  const { format: formatTimelineDate } = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const [leaderboardMode, setLeaderboardMode] = useState<"rated" | "viewed">("rated");
  const siteRating = readScoreGroupAverage(scoreGroup);
  const directSiteAvg = readAverageRating(stats, "site_avg_rating");
  const relatedNewsAvg = readAverageRating(stats, "site_news_aggr_avg_rating");
  const ratingCount = readScoreGroupCount(scoreGroup);
  const scoreRows = buildScoreRows(scoreGroup);
  const totalScoreVotes = scoreRows.reduce((sum, row) => sum + row.count, 0);
  const positiveVotes = scoreRows
    .filter((row) => row.value >= 4)
    .reduce((sum, row) => sum + row.count, 0);
  const positiveShare =
    totalScoreVotes > 0 ? Math.round((positiveVotes / totalScoreVotes) * 100) : null;
  const pricingSummary = useMemo(() => buildDealPricingSummary(ratingRecords), [ratingRecords]);
  const hasBenchmarkRating = directSiteAvg !== null || relatedNewsAvg !== null;
  const benchmarkRows = [
    {
      label: copy.kpiStoreRating,
      name: title,
      value: directSiteAvg,
      includeInChart: hasBenchmarkRating,
      color: "var(--sm-accent-ocean)",
    },
    {
      label: copy.kpiRelatedNewsRating,
      name: copy.benchmarkRelatedNews,
      value: relatedNewsAvg,
      includeInChart: hasBenchmarkRating,
      color: "var(--sm-accent-amber)",
    },
  ];
  const distributionOption = buildRatingDistributionOption(scoreGroup, title, copy);
  const timeOption = buildTimeScatterOption(ratingRecords, copy, formatTimelineDate);
  const radarOption = buildExperienceRadarOption(analyticsExperiences, copy);
  const experienceComparisonOption = buildSiteVsNewsExperienceOption(stats, copy);
  const interestOption = buildInterestVsFeedbackOption(ratingRecords, copy);
  const views = readNumber(countData?.count) ?? 0;

  const leaderboardDeals = useMemo(() => {
    const dealFallback = getEntityDetailMessages(locale).siteAnalytics.dealFallback;
    const scored = ratingRecords.map((record) => ({
      record,
      id: resolveEntityId(record, ""),
      title: resolveEntityTitle(record, dealFallback),
      item: resolveNestedEntity(record, "Item"),
      rating: readRatingValue(record),
      ratingCount: readRatingCount(record),
      views: readNumber(record.page_view) ?? 0,
      price: readNumber(record.price),
    }));

    return scored
      .filter((entry) =>
        leaderboardMode === "rated" ? entry.rating !== null : entry.views > 0,
      )
      .sort((left, right) =>
        leaderboardMode === "rated"
          ? (right.rating ?? 0) - (left.rating ?? 0) || right.ratingCount - left.ratingCount
          : right.views - left.views,
      )
      .slice(0, 6);
  }, [locale, ratingRecords, leaderboardMode]);

  const handleNewsPointClick = (params: unknown) => {
    const target = extractChartPointEntity(params);
    if (target) {
      router.push(`/news-detail/${encodeURIComponent(resolveEntityId(target))}`);
    }
  };

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow={copy.eyebrow}
        title={formatMessage(copy.title, { title })}
        description={copy.description}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsKpiCard
          label={copy.kpiStoreRating}
          value={
            (siteRating ?? directSiteAvg) !== null
              ? `${(siteRating ?? directSiteAvg ?? 0).toFixed(2)} / 5`
              : "—"
          }
          detail={[
            formatMessage(copy.kpiReviews, { count: ratingCount.toLocaleString() }),
            positiveShare !== null && totalScoreVotes > 0
              ? `${positiveShare}% (${formatMessage(copy.kpiPositiveDetail, {
                  positive: positiveVotes.toLocaleString(),
                  total: totalScoreVotes.toLocaleString(),
                })})`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
          accent="brand"
        />
        <AnalyticsKpiCard
          label={copy.kpiRelatedNewsRating}
          value={relatedNewsAvg !== null ? `${relatedNewsAvg.toFixed(2)} / 5` : "—"}
          detail={[
            `${ratingRecords.length.toLocaleString()} ${copy.kpiTrackedDeals}`,
            formatMessage(copy.viewsLabel, { views: views.toLocaleString() }),
          ].join(" · ")}
          accent="ocean"
        />
        <AnalyticsKpiCard
          label={copy.kpiAvgDealPrice}
          value={pricingSummary ? formatAnalyticsUsd(pricingSummary.average) : "—"}
          detail={
            pricingSummary
              ? formatMessage(copy.kpiLowestTracked, {
                  price: formatAnalyticsUsd(pricingSummary.lowest),
                })
              : copy.kpiNoPricedDeals
          }
          accent="emerald"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.benchmarkEyebrow}
          title={formatMessage(copy.benchmarkTitle, { title })}
          className="h-full"
        >
          <RatingSignalChart
            rows={benchmarkRows}
            emptyMessage={copy.benchmarkEmpty}
            showRowsWhenEmpty={false}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.scoreBreakdownEyebrow}
          title={formatMessage(copy.scoreBreakdownTitle, { title })}
          className="h-full"
        >
          <div className="flex flex-1 flex-col justify-between gap-5">
            <div>
              <MouseRatingDisplay value={siteRating} count={ratingCount} simple />
              <div className="mt-5 space-y-3">
                {scoreRows.map((row) => {
                  const share =
                    totalScoreVotes > 0
                      ? Math.round((row.count / totalScoreVotes) * 100)
                      : 0;

                  return (
                    <div
                      key={row.value}
                      className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2 text-[var(--sm-text)]">
                        <Image
                          src={getScoreIcon(row.value)}
                          alt=""
                          width={24}
                          height={24}
                          unoptimized
                          className="h-6 w-auto"
                        />
                        <span className="sm-numeral font-semibold">{row.value}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--sm-surface-subtle)] ring-1 ring-inset ring-[var(--sm-border-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--sm-primary)] transition-all"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                      <span className="sm-numeral min-w-[3.5rem] text-right text-xs font-semibold text-[var(--sm-text-secondary)]">
                        {row.count}
                        {totalScoreVotes > 0 ? (
                          <span className="ml-1 text-[var(--sm-text-muted)]">
                            ({share}%)
                          </span>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--sm-border-subtle)] pt-3.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
              <span>{formatMessage(copy.viewsLabel, { views: views.toLocaleString() })}</span>
              {totalScoreVotes > 0 ? (
                <span className="sm-numeral text-[var(--sm-text-muted)]">
                  {formatMessage(copy.scoredCount, { count: totalScoreVotes.toLocaleString() })}
                </span>
              ) : null}
            </div>
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.distributionEyebrow}
          title={copy.distributionTitle}
          className="h-full"
        >
          <ModernChartSurface
            option={distributionOption}
            height={270}
            emptyMessage={copy.distributionEmpty}
          />
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.timelineEyebrow}
          title={copy.timelineTitle}
          description={copy.timelineDescription}
          className="h-full"
        >
          <ModernChartSurface
            option={timeOption}
            height={340}
            emptyMessage={copy.timelineEmpty}
            onPointClick={handleNewsPointClick}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.communityTagsEyebrow}
          title={copy.communityTagsTitle}
          description={copy.communityTagsDescription}
          className="h-full"
        >
          <ModernChartSurface
            option={radarOption}
            height={340}
            emptyMessage={copy.communityTagsEmpty}
          />
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2 xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.sentimentEyebrow}
          title={copy.sentimentTitle}
          description={copy.sentimentDescription}
          className="h-full"
        >
          <ModernChartSurface
            option={experienceComparisonOption}
            height={320}
            emptyMessage={copy.sentimentEmpty}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.engagementEyebrow}
          title={copy.engagementTitle}
          description={copy.engagementDescription}
          className="h-full"
        >
          <ModernChartSurface
            option={interestOption}
            height={320}
            emptyMessage={copy.engagementEmpty}
            onPointClick={handleNewsPointClick}
          />
        </AnalyticsChartCard>
      </div>

      <AnalyticsChartCard
        eyebrow={copy.leaderboardEyebrow}
        title={copy.leaderboardTitle}
        description={copy.leaderboardDescription}
        controls={
          <div
            role="group"
            aria-label={copy.leaderboardModeAria}
            className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
          >
            {(
              [
                { key: "rated", label: copy.highestRated },
                { key: "viewed", label: copy.mostViewed },
              ] as const
            ).map((mode) => {
              const active = leaderboardMode === mode.key;
              return (
                <button
                  key={mode.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLeaderboardMode(mode.key)}
                  className={[
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                    active
                      ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                      : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                  ].join(" ")}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        }
      >
        {leaderboardDeals.length > 0 ? (
          <div
            role="region"
            aria-label={copy.leaderboardRegionAria}
            className="overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]"
          >
            <table className="min-w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  <th scope="col" className="w-12 px-3 py-2.5">#</th>
                  <th scope="col" className="px-3 py-2.5">{copy.colDeal}</th>
                  <th scope="col" className="px-3 py-2.5">{copy.colItem}</th>
                  <th scope="col" className="px-3 py-2.5 text-right">{copy.colPrice}</th>
                  <th scope="col" className="px-3 py-2.5 text-right">{copy.colRating}</th>
                  <th scope="col" className="px-3 py-2.5 text-right">{copy.colViews}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sm-border-subtle)] bg-[var(--sm-surface)]">
                {leaderboardDeals.map((entry, index) => {
                  const itemId = entry.item ? resolveEntityId(entry.item, "") : "";
                  const itemName = entry.item ? resolveEntityTitle(entry.item, "") : "";
                  return (
                    <tr
                      key={entry.id || `leader-${index}`}
                      className="transition hover:bg-[var(--sm-surface-subtle)]/60"
                    >
                      <td className="sm-numeral px-3 py-2.5 font-bold text-[var(--sm-text-muted)]">
                        {index + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium wrap-anywhere">
                        {entry.id ? (
                          <Link
                            href={`/news-detail/${encodeURIComponent(entry.id)}`}
                            prefetch={false}
                            className="text-[var(--sm-link)] hover:underline"
                          >
                            {entry.title}
                          </Link>
                        ) : (
                          entry.title
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--sm-text-secondary)] wrap-anywhere">
                        {itemId && itemName ? (
                          <Link
                            href={`/item-detail/${encodeURIComponent(itemId)}`}
                            prefetch={false}
                            className="text-[var(--sm-link)] hover:underline"
                          >
                            {itemName}
                          </Link>
                        ) : (
                          itemName || "—"
                        )}
                      </td>
                      <td className="sm-numeral px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                        {entry.price !== null ? formatAnalyticsUsd(entry.price) : "—"}
                      </td>
                      <td className="sm-numeral px-3 py-2.5 text-right whitespace-nowrap text-[var(--sm-text-secondary)]">
                        {entry.rating !== null ? `${entry.rating.toFixed(2)} / 5` : "—"}
                      </td>
                      <td className="sm-numeral px-3 py-2.5 text-right whitespace-nowrap text-[var(--sm-text-muted)]">
                        {entry.views.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyStateCard>
            {copy.leaderboardEmpty}
          </EmptyStateCard>
        )}
      </AnalyticsChartCard>
    </section>
  );
}
