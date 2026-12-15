"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { ModernChartSurface, type ModernChartOption } from "@/components/charts/modern-chart-surface";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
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
      if (Number.isNaN(timestamp)) {
        return null;
      }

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
    data: [{ id: "Ratings", color: "#0f766e", data: points }],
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
    data: [{ id: "News", color: "#0f766e", data: points }],
  };
}

function buildScoreRows(scoreGroup: StatsRecord | null) {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  return [5, 4, 3, 2, 1].map((value) => ({
    value,
    count:
      groups.find((entry) => (readNumber(entry.rating) ?? 0) / 2 === value)?._count ?? 0,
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
  const ratingCount = readScoreGroupCount(scoreGroup);
  const scoreRows = buildScoreRows(scoreGroup);
  const comparisonOption = buildComparisonGaugeOption(title, stats);
  const distributionOption = buildRatingDistributionOption(scoreGroup, title);
  const timeOption = buildTimeScatterOption(ratingRecords);
  const radarOption = buildExperienceRadarOption(analyticsExperiences);
  const interestOption = buildInterestVsFeedbackOption(ratingRecords);
  const views = readNumber(countData?.count) ?? 0;

  const handleNewsPointClick = (params: unknown) => {
    const target =
      typeof params === "object" &&
      params &&
      "data" in params &&
      typeof params.data === "object" &&
      params.data &&
      "entity" in params.data
        ? ((params.data as { entity?: EntityRecord }).entity ?? null)
        : null;

    if (target && typeof target === "object") {
      router.push(`/news-detail/${encodeURIComponent(resolveEntityId(target as EntityRecord))}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">
            {title} vs. all related news rating
          </h3>
          <div className="mt-4">
            <ModernChartSurface
              option={comparisonOption}
              height={280}
              emptyMessage="Comparison data is not available right now."
            />
          </div>
        </div>

        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">{title} Rating Detail</h3>
          <div className="mt-4">
            <MouseRatingDisplay value={siteRating} count={ratingCount} simple />
          </div>
          <div className="mt-5 space-y-3">
            {scoreRows.map((row) => (
              <div key={row.value} className="flex items-center justify-between text-sm text-slate-700">
                <div className="flex items-center gap-3">
                  <Image
                    src={getScoreIcon(row.value)}
                    alt=""
                    width={28}
                    height={28}
                    unoptimized
                    className="h-7 w-auto"
                  />
                  <span>{row.value}</span>
                </div>
                <span className="font-medium">{readNumber(row.count) ?? 0}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4 text-sm font-medium text-slate-700">
            Views: {views.toLocaleString()}
          </div>
        </div>

        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <ModernChartSurface
            option={distributionOption}
            height={280}
            emptyMessage="Rating distribution is not available right now."
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <ModernChartSurface
            option={timeOption}
            height={360}
            emptyMessage="News rating activity over time is not available right now."
            onPointClick={handleNewsPointClick}
          />
        </div>

        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <ModernChartSurface
            option={radarOption}
            height={360}
            emptyMessage="Top experience themes are not available right now."
          />
        </div>
      </div>

      <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <ModernChartSurface
          option={interestOption}
          height={360}
          emptyMessage="Interest and feedback data is not available right now."
          onPointClick={handleNewsPointClick}
        />
      </div>
    </div>
  );
}
