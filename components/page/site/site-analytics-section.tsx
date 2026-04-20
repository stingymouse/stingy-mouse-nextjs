"use client";

import { useRouter } from "next/navigation";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { LegacyEntity, LegacyStats, resolveEntityId } from "@/lib/stingy-mouse-api";

type SiteAnalyticsSectionProps = {
  title: string;
  stats: LegacyStats | null;
  countData: LegacyEntity | null;
  ratingRecords: LegacyEntity[];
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

function readExperienceCount(entry: LegacyEntity) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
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

function readRatingValue(entity: LegacyEntity) {
  if (typeof entity.rating !== "object" || !entity.rating) {
    return null;
  }

  const avg = readObject(entity.rating as Record<string, unknown>, "_avg");
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function buildComparisonOption(title: string, stats: LegacyStats | null) {
  const siteRating = readAverageRating(stats, "site_avg_rating");
  const newsRating = readAverageRating(stats, "site_news_aggr_avg_rating");

  if (siteRating === null && newsRating === null) {
    return null;
  }

  const values = [
    { name: title, value: siteRating ?? 0 },
    { name: "Related News", value: newsRating ?? 0 },
  ];

  return {
    grid: { top: 18, right: 18, bottom: 18, left: 110 },
    xAxis: {
      type: "value",
      min: 0,
      max: 5,
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: values.map((entry) => entry.name),
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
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

function buildExperienceOption(stats: LegacyStats | null) {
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
  );

  if (!labels.length) {
    return null;
  }

  return {
    grid: { top: 18, right: 18, bottom: 40, left: 88 },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: {
      bottom: 0,
      textStyle: { color: "#64748b" },
    },
    xAxis: {
      type: "value",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    series: [
      {
        name: "Site",
        type: "bar",
        data: labels.map((label) => {
          const target = siteExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#00989b" },
      },
      {
        name: "News",
        type: "bar",
        data: labels.map((label) => {
          const target = newsExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#94a3b8" },
      },
    ],
  };
}

function buildTimelineOption(records: LegacyEntity[]) {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "created_at", "updated_at");
      const rating = readRatingValue(record);
      if (!date || rating === null) {
        return null;
      }

      return {
        value: [date, Number(rating.toFixed(2))],
        entity: record,
      };
    })
    .filter((entry): entry is { value: [string, number]; entity: LegacyEntity } => Boolean(entry));

  if (!points.length) {
    return null;
  }

  return {
    grid: { top: 18, right: 24, bottom: 44, left: 58 },
    tooltip: {
      trigger: "item",
      valueFormatter: (value: number) => value.toFixed(2),
    },
    xAxis: {
      type: "time",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#eef7f6" } },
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
        type: "scatter",
        symbolSize: 16,
        data: points,
        itemStyle: { color: "#0f766e" },
      },
    ],
  };
}

export function SiteAnalyticsSection({
  title,
  stats,
  countData,
  ratingRecords,
}: SiteAnalyticsSectionProps) {
  const router = useRouter();
  const siteRating = readAverageRating(stats, "site_avg_rating");
  const newsRating = readAverageRating(stats, "site_news_aggr_avg_rating");
  const views = readNumber(countData?.count) ?? 0;
  const topSiteExpCount = Array.isArray(stats?.site_top_exps) ? stats.site_top_exps.length : 0;
  const comparisonOption = buildComparisonOption(title, stats);
  const experienceOption = buildExperienceOption(stats);
  const timelineOption = buildTimelineOption(ratingRecords);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Site Rating
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {siteRating !== null ? siteRating.toFixed(2) : "N/A"}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            News Rating
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {newsRating !== null ? newsRating.toFixed(2) : "N/A"}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Page Views
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {views.toLocaleString()}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Experience Signals
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {topSiteExpCount.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">
            Site vs. related news rating
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Pulled from the Nest `site/compare` endpoint.
          </p>
          <div className="mt-5">
            <EChartsSurface
              option={comparisonOption}
              height={300}
              emptyMessage="No rating comparison data is available for this site yet."
            />
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">
            Top experience themes
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Comparing direct site experience tags with tags coming from related news.
          </p>
          <div className="mt-5">
            <EChartsSurface
              option={experienceOption}
              height={300}
              emptyMessage="No experience trends are available yet for this site."
            />
          </div>
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h3 className="text-lg font-semibold text-slate-900">
          Related news rating over time
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Click a point to jump into the original news record.
        </p>
        <div className="mt-5">
          <EChartsSurface
            option={timelineOption}
            height={340}
            emptyMessage="No rated news records are available for this site yet."
            onPointClick={(params) => {
              if (
                typeof params === "object" &&
                params &&
                "data" in params &&
                typeof params.data === "object" &&
                params.data &&
                "entity" in params.data &&
                typeof params.data.entity === "object" &&
                params.data.entity
              ) {
                router.push(
                  `/news-detail/${encodeURIComponent(
                    resolveEntityId(params.data.entity as LegacyEntity, "news"),
                  )}`,
                );
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
