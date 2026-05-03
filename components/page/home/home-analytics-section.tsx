"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel, Switch } from "antd";
import { useState } from "react";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  type EntityRecord,
  type HomeDashboardData,
  resolveEntityCount,
  resolveEntityDate,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

const NEARING_EVENTS_RANGE = {
  start_time: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
  end_time: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
} as EntityRecord;

const HOME_HERO_BACKGROUNDS = [
  "border-[#cfe9df] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.96),transparent_32%),radial-gradient(circle_at_82%_18%,rgba(255,214,165,0.34),transparent_26%),linear-gradient(135deg,#e8fff4,#eefcf5_42%,#fff6df)] shadow-[0_24px_60px_rgba(62,120,84,0.14)]",
  "border-[#d9e1f6] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.96),transparent_34%),radial-gradient(circle_at_78%_14%,rgba(255,199,153,0.3),transparent_24%),linear-gradient(135deg,#eef4ff,#edf8ff_44%,#fff2e4)] shadow-[0_24px_60px_rgba(72,102,156,0.14)]",
  "border-[#d6ece9] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.95),transparent_34%),radial-gradient(circle_at_84%_22%,rgba(255,231,176,0.32),transparent_22%),linear-gradient(135deg,#f2fffd,#e8fbfb_46%,#ecf5ff)] shadow-[0_24px_60px_rgba(0,114,128,0.14)]",
  "border-[#e6dbef] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.96),transparent_35%),radial-gradient(circle_at_80%_16%,rgba(255,207,128,0.28),transparent_22%),linear-gradient(135deg,#f8f1ff,#eef7ff_44%,#fff7eb)] shadow-[0_24px_60px_rgba(114,88,154,0.14)]",
];

type HomeAnalyticsSectionProps = {
  data: HomeDashboardData;
};

type SectionCardProps = {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
};

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  accent?: "teal" | "lime" | "blue";
};

function toNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === "object" && value && "count" in value) {
    return toNumber((value as { count?: unknown }).count);
  }

  return 0;
}

function readUpdateCounts(value: unknown) {
  if (!Array.isArray(value)) {
    return { current: 0, previous: 0 };
  }

  return {
    current:
      value[0] && typeof value[0] === "object" && value[0]
        ? toNumber((value[0] as { count?: unknown }).count)
        : 0,
    previous:
      value[1] && typeof value[1] === "object" && value[1]
        ? toNumber((value[1] as { count?: unknown }).count)
        : 0,
  };
}

function toRating(value: unknown) {
  if (typeof value === "object" && value && "_avg" in value) {
    const avg = (value as { _avg?: { rating?: unknown } })._avg;
    if (avg && typeof avg.rating === "number") {
      return avg.rating / 2;
    }
  }

  return null;
}

function formatPrice(value: unknown) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function formatRelativeDate(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (absDays >= 365) {
    return formatter.format(Math.round(diffDays / 365), "year");
  }
  if (absDays >= 30) {
    return formatter.format(Math.round(diffDays / 30), "month");
  }
  if (absDays >= 7) {
    return formatter.format(Math.round(diffDays / 7), "week");
  }

  return formatter.format(diffDays, "day");
}

function formatSignedPercent(value: number) {
  if (!Number.isFinite(value)) {
    return "0%";
  }

  const rounded = Math.round(value * 100) / 100;
  return `${rounded}%`;
}

function computePercentChange(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }

  return ((current - previous) / previous) * 100;
}

function sortByCount(items: EntityRecord[]) {
  return [...items].sort((left, right) => toNumber(right.count) - toNumber(left.count));
}

function buildCompactPieLabel(title: string) {
  const withoutTrailingParens = title.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const compact =
    withoutTrailingParens.length > 0 ? withoutTrailingParens : title.trim();

  return compact
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPopularPieOption(items: EntityRecord[]) {
  const ranked = sortByCount(items).slice(0, 10);

  if (!ranked.length) {
    return null;
  }

  return {
    color: ["#00a7a7", "#5d74d8", "#f3c259", "#eb7672", "#7ecad5", "#a48ad4"],
    tooltip: {
      trigger: "item",
      formatter: (params: {
        data?: { fullName?: string; value?: number };
        name?: string;
        value?: number;
      }) => {
        const label = params.data?.fullName ?? params.name ?? "Item";
        const value =
          typeof params.data?.value === "number"
            ? params.data.value
            : typeof params.value === "number"
              ? params.value
              : 0;

        return `<strong>${label}</strong><br/>${value.toLocaleString()} views`;
      },
    },
    series: [
      {
        type: "pie",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        radius: "50%",
        center: ["50%", "50%"],
        avoidLabelOverlap: true,
        minShowLabelAngle: 0,
        itemStyle: {
          borderColor: "#ffffff",
          borderWidth: 2,
        },
        label: {
          position: "outer",
          alignTo: "edge",
          edgeDistance: 0,
          bleedMargin: 6,
          distanceToLabelLine: 6,
          width: 120,
          overflow: "break",
          lineHeight: 16,
          fontSize: 10,
          color: "#334155",
        },
        labelLine: {
          length: 48,
          length2: 48,
          maxSurfaceAngle: 80,
          smooth: 0.10,
        },
        labelLayout: {
          hideOverlap: true,
          moveOverlap: "shiftY",
        },
        data: ranked.map((item) => ({
          name: buildCompactPieLabel(resolveEntityTitle(item, "Item")),
          fullName: resolveEntityTitle(item, "Item"),
          value: toNumber(item.count),
          entity: item,
        })),
      },
    ],
  };
}

function buildPopularBarOption(title: string, items: EntityRecord[]) {
  const ranked = sortByCount(items).slice(0, 10);

  if (!ranked.length) {
    return null;
  }

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: Array<{ data: { value: number; entity: EntityRecord } }>) => {
        const first = params[0];
        const entity = first?.data.entity;
        if (!entity) {
          return "";
        }
        const rating = toRating(entity.rating);
        return [
          `<strong>${resolveEntityTitle(entity, "Entity")}</strong>`,
          `${first.data.value.toLocaleString()} views`,
          rating !== null ? `Rating: ${rating.toFixed(2)}` : null,
        ]
          .filter(Boolean)
          .join("<br/>");
      },
    },
    grid: { top: 12, right: 0, bottom: 18, left: 0 },
    xAxis: {
      type: "category",
      data: ranked.map((item) => resolveEntityTitle(item, "Entity")),
      axisLabel: { show: false, color: "#64748b" },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 42,
        data: ranked.map((item) => ({
          value: toNumber(item.count),
          entity: item,
          name: resolveEntityTitle(item, "Entity"),
        })),
        showBackground: true,
        backgroundStyle: {
          color: "rgba(180, 180, 180, 0.16)",
        },
        label: {
          show: true,
          position: "insideBottom",
          rotate: 30,
          align: "center",
          verticalAlign: "middle",
          distance: 48,
          fontSize: 13,
          color: "#e9f4ff",
          formatter: (params: { data?: { entity?: EntityRecord; name?: string } }) =>
            resolveEntityTitle(params.data?.entity ?? {}, params.data?.name ?? "Entity"),
        },
        itemStyle: { color: "#5d74d8" },
      },
    ],
  };
}

function buildInflationLineOption(series: EntityRecord[], percentMode: boolean) {
  const lines = series
    .map((entry) => {
      const result =
        entry.data &&
        typeof entry.data === "object" &&
        "Results" in entry.data &&
        typeof entry.data.Results === "object" &&
        entry.data.Results &&
        "series" in entry.data.Results &&
        Array.isArray(entry.data.Results.series)
          ? entry.data.Results.series[0]
          : null;

      const rows =
        result &&
        typeof result === "object" &&
        "data" in result &&
        Array.isArray(result.data)
          ? result.data
          : [];

      const parsed = [...rows]
        .reverse()
        .map((row) => {
          if (
            typeof row !== "object" ||
            !row ||
            typeof row.year !== "string" ||
            typeof row.periodName !== "string"
          ) {
            return null;
          }

          const value =
            "value" in row && typeof row.value === "string" ? Number(row.value) : null;
          const date = new Date(`${row.periodName} 1, ${row.year}`);
          if (value === null || Number.isNaN(date.getTime())) {
            return null;
          }

          return {
            date: date.toISOString(),
            value,
          };
        })
        .filter((row): row is { date: string; value: number } => Boolean(row));

      const values = percentMode
        ? parsed
            .map((row, index, allRows) => {
              if (index < 12) {
                return null;
              }
              const previous = allRows[index - 12];
              const percent = ((row.value - previous.value) / previous.value) * 100;
              return [row.date, Number(percent.toFixed(2))];
            })
            .filter((row): row is [string, number] => Boolean(row))
        : parsed.map((row) => [row.date, row.value] as [string, number]);

      if (!values.length) {
        return null;
      }

      return {
        name:
          typeof entry.name === "string" && entry.name.trim()
            ? entry.name.trim()
            : "CPI Series",
        type: "line",
        smooth: true,
        showSymbol: false,
        data: values,
      };
    })
    .filter(
      (
        line,
      ): line is {
        name: string;
        type: string;
        smooth: boolean;
        showSymbol: boolean;
        data: Array<[string, number]>;
      } => Boolean(line),
    );

  if (!lines.length) {
    return null;
  }

  return {
    color: ["#00a7a7", "#5d74d8", "#f3c259", "#eb7672"],
    tooltip: {
      trigger: "axis",
      valueFormatter: (value: number) =>
        percentMode ? `${value.toFixed(2)}%` : value.toFixed(2),
    },
    legend: {
      top: 0,
      data: lines.map((line) => line.name),
      textStyle: { color: "#6b7280" },
    },
    grid: { top: "24%", right: 12, bottom: 24, left: 36 },
    xAxis: {
      type: "time",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#eef7f6" } },
    },
    yAxis: {
      type: "value",
      scale: true,
      axisLabel: {
        color: "#64748b",
        formatter: (value: number) => (percentMode ? `${value}%` : `${value}`),
      },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    series: lines,
  };
}

function buildEventDateRange(event: EntityRecord) {
  const formatShortDate = (value: unknown) => {
    if (typeof value !== "string") {
      return null;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const start = formatShortDate(event.start_time);
  const end = formatShortDate(event.end_time);

  if (start && end) {
    return `${start} - ${end}`;
  }

  return start ?? end;
}

function SectionCard({
  eyebrow,
  title,
  description,
  action,
  children,
}: SectionCardProps) {
  return (
    <div className="overflow-visible rounded-[2rem] border border-[#d5eded] bg-[linear-gradient(180deg,#ffffff,#f8fcfc)] shadow-[0_24px_60px_rgba(0,96,107,0.08)]">
      <div className="border-b border-[#e6f4f4] px-6 py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#007c83]">
              {eyebrow}
            </p>
            <h2 className="mt-2 text-[1.35rem] font-semibold text-slate-900">
              {title}
            </h2>
            {description ? (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </div>
      <div className="px-6 py-6">{children}</div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  accent = "teal",
}: MetricCardProps) {
  const accentClasses =
    accent === "lime"
      ? "from-[#ebf9d7] to-[#f7fff0] text-[#4f7b18]"
      : accent === "blue"
        ? "from-[#e6eeff] to-[#f7f9ff] text-[#3652a4]"
        : "from-[#dbf8f6] to-[#f8ffff] text-[#007c83]";

  return (
    <div className="rounded-[1.5rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5 shadow-[0_18px_44px_rgba(15,23,42,0.05)]">
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>
      <div className={`mt-4 inline-flex rounded-full bg-[linear-gradient(135deg,var(--tw-gradient-stops))] px-4 py-2 text-[1.8rem] font-semibold leading-none ${accentClasses}`}>
        {value}
      </div>
      {detail ? (
        <p className="mt-4 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-slate-400">
          {detail}
        </p>
      ) : null}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
      {message}
    </div>
  );
}

export function HomeAnalyticsSection({ data }: HomeAnalyticsSectionProps) {
  const router = useRouter();
  const [percentMode, setPercentMode] = useState(false);
  const [entityTab, setEntityTab] = useState<"sites" | "brands">("brands");

  const newsUpdates = readUpdateCounts(data.newsUpdatedCount);
  const itemUpdates = readUpdateCounts(data.itemUpdatedCount);
  const ratingUpdates = readUpdateCounts(data.ratingUpdatedCount);
  const ratingPercent = computePercentChange(
    ratingUpdates.current,
    ratingUpdates.previous,
  );
  const combinedCurrent = newsUpdates.current + itemUpdates.current;
  const combinedPrevious = newsUpdates.previous + itemUpdates.previous;
  const combinedPercent = computePercentChange(combinedCurrent, combinedPrevious);

  const rankedBrands = sortByCount(data.brands);
  const rankedSites = sortByCount(data.sites);
  const rankedNews = sortByCount(data.news);
  const usingRecentNewsFallback =
    rankedNews.length > 0 &&
    rankedNews.every((item) => resolveEntityCount(item) === null);
  const topBrand = rankedBrands[0] ?? null;
  const topSite = rankedSites[0] ?? null;
  const featuredEvent = data.events[0] ?? null;
  const heroBackgroundClass =
    HOME_HERO_BACKGROUNDS[
      (
        combinedCurrent +
        combinedPrevious +
        rankedBrands.length +
        rankedSites.length +
        rankedNews.length +
        data.events.length
      ) % HOME_HERO_BACKGROUNDS.length
    ] ?? HOME_HERO_BACKGROUNDS[0];

  const itemOption = buildPopularPieOption(data.items);
  const siteOption = buildPopularBarOption("Popular Sites", data.sites);
  const brandOption = buildPopularBarOption("Popular Brands", data.brands);
  const inflationOption = buildInflationLineOption(data.inflationSeries, percentMode);

  return (
    <section className="space-y-8">
      <PageIntro
        title="StingyMouse"
        className={heroBackgroundClass}
        aside={
          <div className="w-full max-w-sm rounded-[1.5rem] border border-[#cceceb] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.98),rgba(220,248,245,0.98)_45%,rgba(214,239,255,0.98))] p-5 shadow-[0_22px_50px_rgba(0,96,107,0.12)]">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#007c83]">
              Live Leaders
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[1.25rem] border border-white/80 bg-white/70 px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Top Brand
                </p>
                {topBrand ? (
                  <Link
                    href={`/brand-detail/${resolveEntityId(topBrand)}`}
                    className="mt-1 block text-lg font-semibold text-slate-900 transition hover:text-[#007c83]"
                  >
                    {resolveEntityTitle(topBrand, "Brand")}
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">No brand activity yet.</p>
                )}
              </div>
              <div className="rounded-[1.25rem] border border-white/80 bg-white/70 px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Upcoming Event
                </p>
                {featuredEvent ? (
                  <Link
                    href="/event-list"
                    className="mt-1 block text-lg font-semibold text-slate-900 transition hover:text-[#007c83]"
                  >
                    {resolveEntityTitle(featuredEvent, "Event")}
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">No event scheduled yet.</p>
                )}
                {featuredEvent && buildEventDateRange(featuredEvent) ? (
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#007c83]">
                    {buildEventDateRange(featuredEvent)}
                  </p>
                ) : null}
              </div>
              <div className="rounded-[1.25rem] border border-white/80 bg-white/70 px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)] sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Top Store
                </p>
                {topSite ? (
                  <Link
                    href={`/site-detail/${resolveEntityId(topSite)}`}
                    className="mt-1 block text-lg font-semibold text-slate-900 transition hover:text-[#007c83]"
                  >
                    {resolveEntityTitle(topSite, "Site")}
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">No site activity yet.</p>
                )}
              </div>
            </div>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Ratings Activity"
          value={`${ratingPercent >= 0 ? "↑" : "↓"} ${formatSignedPercent(ratingPercent)}`}
          detail="30D vs prior 30D"
          accent="lime"
        />
        <MetricCard
          label="News Updates"
          value={newsUpdates.current.toLocaleString()}
          detail={`${combinedPercent >= 0 ? "Up" : "Down"} ${formatSignedPercent(Math.abs(combinedPercent))}`}
          accent="teal"
        />
        <MetricCard
          label="Item Updates"
          value={itemUpdates.current.toLocaleString()}
          detail="Last 30D"
          accent="blue"
        />
        <MetricCard
          label="Most Viewed Brand"
          value={topBrand ? resolveEntityTitle(topBrand, "Brand") : "N/A"}
          detail={
            topBrand
              ? `${toNumber(topBrand.count).toLocaleString()} Views`
              : "No Activity"
          }
          accent="teal"
        />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)]">
        <div className="space-y-8">
          <SectionCard
            eyebrow="Attention Board"
            title={
              usingRecentNewsFallback
                ? "Latest news added recently"
                : "Popular news people are opening right now"
            }
            description={
              usingRecentNewsFallback
                ? "Recent news is shown here because there has not been any fresh news-click activity in the current popularity window yet."
                : "The top stories combine page attention, recency, and any deal pricing we have captured."
            }
          >
            {rankedNews.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {rankedNews.slice(0, 4).map((item, index) => {
                  const id = resolveEntityId(item, `news-${index + 1}`);
                  const title = resolveEntityTitle(item, `News ${index + 1}`);
                  const date = formatRelativeDate(resolveEntityDate(item));
                  const image = resolveEntityImage(item);
                  const price = formatPrice(item.price);
                  const shipping = formatPrice(item.shipping);
                  const rating = toRating(item.rating);

                  return (
                    <Link
                      key={id}
                      href={`/news-detail/${encodeURIComponent(id)}`}
                      className="grid gap-4 py-4 transition hover:bg-[#fbffff] md:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
                    >
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                        {image ? (
                          <Image
                            src={image}
                            alt={title}
                            width={56}
                            height={56}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[0.65rem] uppercase tracking-[0.1em] text-slate-400">
                            N/A
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[1.02rem] font-semibold text-slate-800">
                          {title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                          {date ? <span>Posted {date}</span> : null}
                          {rating !== null ? (
                            <span className="text-[#77c7cd]">
                              {"◔".repeat(Math.max(1, Math.min(5, Math.round(rating))))}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="text-right text-[1rem] font-medium text-slate-700">
                        {price ? (
                          <span>
                            {price}
                            {shipping ? ` + ${shipping}` : ""}
                          </span>
                        ) : (
                          <span className="text-sm text-slate-400">No price</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState message="No popular news data is available yet." />
            )}
          </SectionCard>

          <SectionCard
            eyebrow="Traffic Split"
            title={entityTab === "brands" ? "Which brands are pulling attention" : "Which stores are getting visits"}
            description="Switch between brand and site traffic without leaving the home page."
            action={
              <div className="inline-flex rounded-full border border-[#d5ece9] bg-[#f5fbfb] p-1">
                {[
                  { key: "brands", label: "Brands" },
                  { key: "sites", label: "Sites" },
                ].map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setEntityTab(option.key as "sites" | "brands")}
                    className={[
                      "cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition",
                      entityTab === option.key
                        ? "bg-[#007c83] text-white shadow-[0_10px_24px_rgba(0,124,131,0.22)]"
                        : "text-slate-600 hover:text-slate-900",
                    ].join(" ")}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            }
          >
            <EChartsSurface
              option={entityTab === "brands" ? brandOption : siteOption}
              height={320}
              emptyMessage={
                entityTab === "brands"
                  ? "Popular brand data is not available yet."
                  : "Popular site data is not available yet."
              }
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

                if (!target) {
                  return;
                }

                router.push(
                  entityTab === "brands"
                    ? `/brand-detail/${resolveEntityId(target)}`
                    : `/site-detail/${resolveEntityId(target)}`,
                );
              }}
            />
          </SectionCard>
        </div>

        <div className="space-y-8">
          <SectionCard
            eyebrow="Item Pulse"
            title="Popular items people are viewing"
            description="A 30-day view of the individual items drawing the most attention across the site."
          >
            <EChartsSurface
              option={itemOption}
              height={360}
              emptyMessage="Popular item data is not available yet."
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
                  router.push(`/item-detail/${resolveEntityId(target)}`);
                }
              }}
            />
          </SectionCard>

          <SectionCard
            eyebrow="Macro Context"
            title="Inflation trendline"
            description="Consumer Price Index context from the Bureau of Labor Statistics, useful for reading deals against broader cost movement."
            action={
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="flex items-center gap-2 rounded-full border border-[#d8eded] bg-[#f6fbfb] px-3 py-2">
                  <Switch checked={percentMode} onChange={setPercentMode} />
                  <span>{percentMode ? "Percent" : "Value"}</span>
                </div>
                <a
                  href="https://www.bls.gov/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#007c83] underline"
                >
                  BLS source
                </a>
              </div>
            }
          >
            <EChartsSurface
              option={inflationOption}
              height={300}
              emptyMessage="Inflation data is not available right now."
            />
          </SectionCard>
        </div>
      </div>

      <SectionCard
        eyebrow="Calendar Watch"
        title="Upcoming events worth keeping an eye on"
        description="Recent and upcoming events pulled into one space so the home page stays useful even when charts are quiet."
      >
        {data.events.length > 0 ? (
          <div className="relative overflow-hidden rounded-[1.5rem] border border-[#e3f2f1] bg-white">
            <Carousel autoplay autoplaySpeed={10000} dots={false}>
              {data.events.map((event, index) => {
                const id = resolveEntityId(event, `event-${index + 1}`);
                const title = resolveEntityTitle(event, `Event ${index + 1}`);
                const summary =
                  resolveEntityDescription(event) ??
                  "An upcoming event worth keeping an eye on.";
                const dateRange = buildEventDateRange(event);

                return (
                  <Link
                    key={id}
                    href="/event-list"
                    className="flex min-h-72 flex-col justify-center bg-[radial-gradient(circle_at_top,rgba(232,250,249,0.9),transparent_46%),linear-gradient(180deg,#ffffff,#f8fcfc)] px-8 py-10 text-center transition hover:bg-[#f7fbfb]"
                  >
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#007c83]">
                      Upcoming Event
                    </p>
                    <h3 className="mt-3 text-3xl font-semibold text-slate-800">
                      {title}
                    </h3>
                    <p className="mx-auto mt-4 max-w-3xl text-sm leading-7 text-slate-600">
                      {summary}
                    </p>
                    {dateRange ? (
                      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#007c83]">
                        {dateRange}
                      </p>
                    ) : null}
                  </Link>
                );
              })}
            </Carousel>
          </div>
        ) : (
          <EmptyState
            message={`No events are active right now (${buildEventDateRange(NEARING_EVENTS_RANGE)}).`}
          />
        )}
      </SectionCard>

    </section>
  );
}
