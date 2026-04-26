"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { EChartsSurface } from "@/components/charts/echarts-surface";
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

function buildComparisonGaugeOption(title: string, stats: StatsRecord | null) {
  const siteRating = readAverageRating(stats, "site_avg_rating");
  const siteCount = readObject(stats, "site_avg_rating")
    ? readNumber(readObject(stats, "site_avg_rating")?._count) ?? 0
    : 0;
  const newsRating = readAverageRating(stats, "site_news_aggr_avg_rating");
  const newsCount = readObject(stats, "site_news_aggr_avg_rating")
    ? readNumber(readObject(stats, "site_news_aggr_avg_rating")?._count) ?? 0
    : 0;

  if (siteRating === null && newsRating === null) {
    return null;
  }

  return {
    series: [
      {
        min: 0,
        max: 5,
        startAngle: 90,
        endAngle: -270,
        radius: "88%",
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: false },
        axisLine: {
          lineStyle: {
            width: 28,
            color: [[1, "#edf7f7"]],
          },
        },
        progress: {
          show: true,
          overlap: false,
          roundCap: false,
          clip: false,
          itemStyle: {
            borderWidth: 1,
            borderColor: "#ffffff",
          },
        },
        type: "gauge",
        center: ["50%", "50%"],
        data: [
          {
            value: siteRating ?? 0,
            name: title,
            title: { offsetCenter: ["0%", "-34%"] },
            detail: { offsetCenter: ["0%", "-10%"] },
          },
          {
            value: newsRating ?? 0,
            name: "Related News",
            title: { offsetCenter: ["0%", "20%"] },
            detail: { offsetCenter: ["0%", "44%"] },
          },
        ],
        title: {
          fontSize: 15,
          color: "#274f56",
        },
        detail: {
          fontSize: 14,
          color: "#0f172a",
          formatter: (value: number) => {
            const isSite = Math.abs(value - (siteRating ?? 0)) < 0.001;
            const count = isSite ? siteCount : newsCount;
            return `{scoreIcon|} ${value.toFixed(2)} (${count})`;
          },
          rich: {
            scoreIcon: {
              height: 28,
              width: 28,
              align: "center",
              backgroundColor: {
                image: "/assets/theme-mouse/score/c4.svg",
              },
            },
          },
        },
        itemStyle: {
          color: (params: { dataIndex: number }) =>
            params.dataIndex === 0 ? "#31b8bb" : "#7ea3a9",
        },
      },
    ],
  } satisfies Record<string, unknown>;
}

function buildRatingDistributionOption(scoreGroup: StatsRecord | null, title: string) {
  const groups = Array.isArray(scoreGroup?.group) ? scoreGroup.group : [];
  if (!groups.length) {
    return null;
  }

  const total = groups.reduce((acc, cur) => acc + (readNumber(cur._count) ?? 0), 0);

  return {
    title: {
      text: `${title} Rating Distribution`,
      subtext: "Based on all submitted ratings",
      left: 10,
      top: 10,
      textStyle: { fontSize: 16, fontWeight: 600, color: "#0f172a" },
      subtextStyle: { color: "#64748b" },
    },
    legend: {
      bottom: "6%",
      right: "4%",
      orient: "vertical",
      data: ["1", "2", "3", "4", "5"],
      formatter: (value: string) => `{score${value}|}`,
      textStyle: {
        rich: {
          score1: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c1.svg" } },
          score2: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c2.svg" } },
          score3: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c3.svg" } },
          score4: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c4.svg" } },
          score5: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c5.svg" } },
        },
      },
    },
    tooltip: { trigger: "item" },
    series: [
      {
        top: "24%",
        right: "24%",
        bottom: "4%",
        type: "pie",
        radius: ["24%", "66%"],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 0,
          borderColor: "#ffffff",
          borderWidth: 2,
          color: (param: { data: { name: string } }) => {
            switch (param.data.name) {
              case "1":
                return "#ebf9f9";
              case "2":
                return "#a7e5e5";
              case "3":
                return "#3dc5c5";
              case "4":
                return "#00989b";
              case "5":
                return "#00606b";
              default:
                return "#94a3b8";
            }
          },
        },
        label: { show: false },
        emphasis: {
          label: {
            show: true,
            fontSize: 28,
            fontWeight: 700,
            formatter: (param: { value: number }) =>
              total > 0 ? `${Math.round((param.value / total) * 100)}%` : "0%",
          },
        },
        labelLine: { show: false },
        data: groups.map((entry) => ({
          value: readNumber(entry._count) ?? 0,
          name: String((readNumber(entry.rating) ?? 0) / 2),
        })),
      },
    ],
  } satisfies Record<string, unknown>;
}

function buildTimeScatterOption(records: EntityRecord[]) {
  const points = records
    .map((record) => {
      const date = readDateValue(record, "updated_at", "created_at");
      const rating = readRatingValue(record);
      if (!date || rating === null) {
        return null;
      }

      return {
        name: typeof record.title === "string" ? record.title : "News",
        value: [date, rating, record],
      };
    })
    .filter((entry): entry is { name: string; value: [string, number, EntityRecord] } => Boolean(entry));

  if (!points.length) {
    return null;
  }

  return {
    title: {
      text: "All Related News Rating by Time Posted",
      subtext: "See how ratings change over time",
      left: "center",
      textStyle: { fontSize: 16, fontWeight: 600, color: "#0f172a" },
      subtextStyle: { color: "#64748b" },
    },
    grid: {
      left: 76,
      bottom: 36,
      right: 28,
      top: 72,
    },
    tooltip: { trigger: "item" },
    xAxis: {
      type: "time",
      splitLine: { show: true, lineStyle: { color: "#e8f4f4" } },
      axisLabel: { color: "#64748b" },
    },
    yAxis: {
      type: "value",
      min: 0.5,
      max: 5,
      splitLine: { show: true, lineStyle: { color: "#e8f4f4" } },
      axisLabel: {
        formatter: (value: number) => `{score${Math.round(value)}|}`,
        rich: {
          score1: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c1.svg" } },
          score2: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c2.svg" } },
          score3: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c3.svg" } },
          score4: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c4.svg" } },
          score5: { height: 36, width: 36, backgroundColor: { image: "/assets/theme-mouse/score/c5.svg" } },
        },
      },
    },
    series: [
      {
        type: "scatter",
        symbolSize: 18,
        itemStyle: {
          shadowBlur: 4,
          shadowColor: "#00b3b3",
          shadowOffsetY: 3,
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0.5,
            y2: 1,
            colorStops: [
              { offset: 0, color: "#3dc5c5" },
              { offset: 1, color: "#00989b" },
            ],
          },
        },
        data: points,
      },
    ],
  } satisfies Record<string, unknown>;
}

function buildExperienceRadarOption(experiences: EntityExperienceBundle | null) {
  const keywords = Array.isArray(experiences?.all) ? experiences.all.slice(0, 8) : [];
  if (!keywords.length) {
    return null;
  }

  return {
    title: {
      text: "Top keywords",
      subtext: "User Experience",
      left: "center",
      top: 10,
      textStyle: { fontSize: 16, fontWeight: 600, color: "#0f172a" },
      subtextStyle: { color: "#64748b" },
    },
    tooltip: { trigger: "item" },
    radar: {
      indicator: keywords.map((entry) => ({
        name: typeof entry.name === "string" ? entry.name : "Experience",
        max: Math.max(...keywords.map((item) => readExperienceCount(item)), 1),
      })),
      startAngle: 90,
      splitNumber: 4,
      name: {
        textStyle: {
          color: "#72acd1",
        },
      },
      splitArea: {
        areaStyle: {
          color: [
            "rgba(114, 172, 209, 0.18)",
            "rgba(114, 172, 209, 0.32)",
            "rgba(114, 172, 209, 0.5)",
            "rgba(114, 172, 209, 0.68)",
          ],
        },
      },
      axisLine: { lineStyle: { color: "rgba(255,255,255,0.55)" } },
      splitLine: { lineStyle: { color: "rgba(255,255,255,0.55)" } },
    },
    series: [
      {
        type: "radar",
        data: [
          {
            value: keywords.map((entry) => readExperienceCount(entry)),
            name: "Site Keywords",
            symbol: "rect",
            symbolSize: 5,
            lineStyle: { type: "dashed", color: "#0f766e" },
            itemStyle: { color: "#0f766e" },
            areaStyle: { color: "rgba(15,118,110,0.18)" },
          },
        ],
      },
    ],
  } satisfies Record<string, unknown>;
}

function buildInterestVsFeedbackOption(records: EntityRecord[]) {
  const points = records.map((record) => {
    const ratingCount =
      typeof record.rating === "object" && record.rating && "_count" in record.rating
        ? readNumber((record.rating as { _count?: unknown })._count) ?? 0
        : 0;
    const views = readNumber(record.page_view) ?? 0;
    const rating = readRatingValue(record) ?? 0;

    return {
      name: typeof record.title === "string" ? record.title : "News",
      value: [ratingCount, views, record],
      symbol: `image://${getScoreIcon(rating)}`,
    };
  });

  if (!points.length) {
    return null;
  }

  return {
    title: {
      text: "All Related News Interest Vs. Feedback",
      subtext: "Compare rating activity with page views",
      left: "center",
      textStyle: { fontSize: 16, fontWeight: 600, color: "#0f172a" },
      subtextStyle: { color: "#64748b" },
    },
    grid: {
      left: 60,
      bottom: 48,
      right: 60,
      top: 72,
    },
    tooltip: { trigger: "item" },
    xAxis: {
      type: "value",
      name: "Feedback (Rating Count)",
      nameLocation: "center",
      nameTextStyle: { padding: [12, 0, 0, 0], color: "#64748b" },
      splitLine: { lineStyle: { type: "dashed", color: "#dceeee" } },
      axisLabel: { color: "#64748b" },
    },
    yAxis: {
      type: "value",
      name: "Interest (Page Views)",
      nameTextStyle: { color: "#64748b" },
      splitLine: { lineStyle: { type: "dashed", color: "#dceeee" } },
      axisLabel: { color: "#64748b" },
    },
    series: [
      {
        type: "scatter",
        symbolSize: 42,
        symbol: (value: [number, number, EntityRecord], params: { dataIndex: number }) =>
          points[params.dataIndex]?.symbol ?? "circle",
        data: points,
      },
    ],
  } satisfies Record<string, unknown>;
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
      "value" in params.data &&
      Array.isArray(params.data.value)
        ? params.data.value[2]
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
            <EChartsSurface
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
          <EChartsSurface
            option={distributionOption}
            height={280}
            emptyMessage="Rating distribution is not available right now."
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <EChartsSurface
            option={timeOption}
            height={360}
            emptyMessage="News rating activity over time is not available right now."
            onPointClick={handleNewsPointClick}
          />
        </div>

        <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <EChartsSurface
            option={radarOption}
            height={360}
            emptyMessage="Top experience themes are not available right now."
          />
        </div>
      </div>

      <div className="border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <EChartsSurface
          option={interestOption}
          height={360}
          emptyMessage="Interest and feedback data is not available right now."
          onPointClick={handleNewsPointClick}
        />
      </div>
    </div>
  );
}
