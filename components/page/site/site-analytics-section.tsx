"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { ModernChartSurface, type ModernChartOption } from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
  extractChartPointEntity,
} from "@/components/page/shared/analytics-primitives";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import { STINGYMOUSE_PALETTE } from "@/lib/theme-tokens";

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

function getScoreIcon(value: number) {
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

function buildComparisonGaugeOption(
  title: string,
  stats: StatsRecord | null,
): ModernChartOption | null {
  const siteRating = readAverageRating(stats, "site_avg_rating");
  const newsRating = readAverageRating(stats, "site_news_aggr_avg_rating");

  if (siteRating === null && newsRating === null) {
    return null;
  }

  return {
    chart: "gauge",
    min: 0,
    max: 5,
    data: [
      { value: Number((siteRating ?? 0).toFixed(2)), label: title },
      { value: Number((newsRating ?? 0).toFixed(2)), label: "Related News" },
    ],
  };
}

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
    title: `${title} Rating Distribution`,
    data,
  };
}

function buildTimeScatterOption(records: EntityRecord[]): ModernChartOption | null {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "updated_at", "created_at");
      const rating = readRatingValue(record);
      if (!date || rating === null) {
        return null;
      }

      const timestamp = Date.parse(date);

      return {
        x: timestamp,
        y: rating,
        label: typeof record.title === "string" ? record.title : "News",
        entity: record,
      };
    })
    .filter(
      (point): point is { x: number; y: number; label: string; entity: EntityRecord } =>
        Boolean(point),
    );

  if (!points.length) {
    return null;
  }

  return {
    chart: "scatter",
    title: "All Related News Rating by Time Posted",
    data: [{ id: "Ratings", color: STINGYMOUSE_PALETTE.brand500, data: points }],
  };
}

function buildExperienceRadarOption(
  experiences: EntityExperienceBundle | null,
): ModernChartOption | null {
  const keywords = Array.isArray(experiences?.all) ? experiences.all.slice(0, 8) : [];
  if (!keywords.length) {
    return null;
  }

  return {
    chart: "radar",
    title: "Top keywords",
    indexBy: "metric",
    keys: ["count"],
    data: keywords.map((entry) => ({
      metric: typeof entry.name === "string" ? entry.name : "Experience",
      count: readExperienceCount(entry),
    })),
  };
}

function buildInterestVsFeedbackOption(records: EntityRecord[]): ModernChartOption | null {
  const points = records
    .map((record) => {
      const ratingCount =
        typeof record.rating === "object" && record.rating && "_count" in record.rating
          ? readNumber((record.rating as { _count?: unknown })._count) ?? 0
          : 0;
      const views = readNumber(record.page_view) ?? 0;

      return {
        x: ratingCount,
        y: views,
        label: typeof record.title === "string" ? record.title : "News",
        entity: record,
      };
    })
    .filter((point) => point.x > 0 || point.y > 0);

  if (!points.length) {
    return null;
  }

  return {
    chart: "scatter",
    title: "All Related News Interest Vs. Feedback",
    xTitle: "Feedback (Rating Count)",
    yTitle: "Interest (Page Views)",
    data: [{ id: "News", color: STINGYMOUSE_PALETTE.brand450, data: points }],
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

export function SiteAnalyticsSection({
  title,
  stats,
  countData,
  ratingRecords,
  scoreGroup,
  analyticsExperiences,
}: SiteAnalyticsSectionProps) {
  const router = useRouter();
  const siteRating = readScoreGroupAverage(scoreGroup);
  const directSiteAvg = readAverageRating(stats, "site_avg_rating");
  const relatedNewsAvg = readAverageRating(stats, "site_news_aggr_avg_rating");
  const ratingCount = readScoreGroupCount(scoreGroup);
  const scoreRows = buildScoreRows(scoreGroup);
  const totalScoreVotes = scoreRows.reduce((sum, row) => sum + row.count, 0);
  const comparisonOption = buildComparisonGaugeOption(title, stats);
  const distributionOption = buildRatingDistributionOption(scoreGroup, title);
  const timeOption = buildTimeScatterOption(ratingRecords);
  const radarOption = buildExperienceRadarOption(analyticsExperiences);
  const interestOption = buildInterestVsFeedbackOption(ratingRecords);
  const views = readNumber(countData?.count) ?? 0;

  const handleNewsPointClick = (params: unknown) => {
    const target = extractChartPointEntity(params);
    if (target) {
      router.push(`/news-detail/${encodeURIComponent(resolveEntityId(target))}`);
    }
  };

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow="Store Insights"
        title={`${title} analytics overview`}
        description="Ratings distribution, community experience signals, and deal engagement."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnalyticsKpiCard
          label="Store Rating"
          value={
            (siteRating ?? directSiteAvg) !== null
              ? `${(siteRating ?? directSiteAvg ?? 0).toFixed(2)} / 5`
              : "—"
          }
          detail={`${ratingCount.toLocaleString()} reviews`}
          accent="brand"
        />
        <AnalyticsKpiCard
          label="Related News Rating"
          value={relatedNewsAvg !== null ? `${relatedNewsAvg.toFixed(2)} / 5` : "—"}
          detail="Average across store deals"
          accent="emerald"
        />
        <AnalyticsKpiCard
          label="Tracked Deals"
          value={ratingRecords.length.toLocaleString()}
          detail="News records analyzed"
          accent="ocean"
        />
        <AnalyticsKpiCard
          label="Total Views"
          value={views.toLocaleString()}
          detail="Store page visits"
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow="Benchmark"
          title={`${title} vs. all related news rating`}
          className="h-full"
        >
          <ModernChartSurface
            option={comparisonOption}
            height={270}
            emptyMessage="Comparison data is not available right now."
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Score Breakdown"
          title={`${title} Rating Detail`}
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
                      <span className="sm-numeral min-w-[2rem] text-right text-xs font-semibold text-[var(--sm-text-secondary)]">
                        {row.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--sm-border-subtle)] pt-3.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
              <span>Views: {views.toLocaleString()}</span>
              {totalScoreVotes > 0 ? (
                <span className="sm-numeral text-[var(--sm-text-muted)]">
                  {totalScoreVotes.toLocaleString()} scored
                </span>
              ) : null}
            </div>
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Distribution"
          title="Rating Share"
          className="h-full"
        >
          <ModernChartSurface
            option={distributionOption}
            height={270}
            emptyMessage="Rating distribution is not available right now."
          />
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow="Timeline"
          title="News Rating Activity Over Time"
          description="Click any point to inspect the corresponding deal."
          className="h-full"
        >
          <ModernChartSurface
            option={timeOption}
            height={340}
            emptyMessage="News rating activity over time is not available right now."
            onPointClick={handleNewsPointClick}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Community Tags"
          title="Top Experience Themes"
          description="Most frequent shopper experience keywords."
          className="h-full"
        >
          <ModernChartSurface
            option={radarOption}
            height={340}
            emptyMessage="Top experience themes are not available right now."
          />
        </AnalyticsChartCard>
      </div>

      <AnalyticsChartCard
        eyebrow="Engagement"
        title="Interest vs. Feedback"
        description="Compares deal page views against community rating counts. Click any point to open the deal."
      >
        <ModernChartSurface
          option={interestOption}
          height={340}
          emptyMessage="Interest and feedback data is not available right now."
          onPointClick={handleNewsPointClick}
        />
      </AnalyticsChartCard>
    </section>
  );
}
