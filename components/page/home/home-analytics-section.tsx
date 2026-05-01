"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel, Switch, Tabs } from "antd";
import { useState } from "react";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import {
  HomeDashboardData,
  EntityRecord,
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

type HomeAnalyticsSectionProps = {
  data: HomeDashboardData;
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

function buildPopularPieOption(title: string, items: EntityRecord[]) {
  const ranked = [...items]
    .sort((left, right) => toNumber(right.count) - toNumber(left.count))
    .slice(0, 10);

  if (!ranked.length) {
    return null;
  }

  return {
    color: ["#6275bf", "#9bc77b", "#f4cd67", "#eb7672", "#7ecad5", "#a48ad4"],
    title: {
      text: title,
      left: "left",
      textStyle: { color: "#8c8c8c", fontSize: 16, fontWeight: 600 },
      subtext: "Base on views in last 30 days",
      subtextStyle: { color: "#888888", fontSize: 12 },
    },
    tooltip: {
      trigger: "item",
      valueFormatter: (value: number) => `${value.toLocaleString()} views`,
    },
    series: [
      {
        type: "pie",
        radius: "80%",
        top: 36,
        itemStyle: {
          borderColor: "#ffffff",
          borderWidth: 2,
        },
        label: {
          formatter: "{b}",
          color: "#334155",
        },
        data: ranked.map((item) => ({
          name: resolveEntityTitle(item, "Item"),
          value: toNumber(item.count),
          entity: item,
        })),
      },
    ],
  };
}

function buildPopularBarOption(title: string, items: EntityRecord[]) {
  const ranked = [...items]
    .sort((left, right) => toNumber(right.count) - toNumber(left.count))
    .slice(0, 10);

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
    grid: { top: 0, right: 0, bottom: 20, left: 0 },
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
        data: ranked.map((item) => ({
          value: toNumber(item.count),
          entity: item,
          name: resolveEntityTitle(item, "Entity"),
        })),
        showBackground: true,
        backgroundStyle: {
          color: "rgba(180, 180, 180, 0.2)",
        },
        label: {
          show: true,
          position: "insideBottom",
          rotate: 30,
          align: "center",
          verticalAlign: "middle",
          distance: 48,
          fontSize: 14,
          color: "#dce4ff",
          formatter: (params: { data?: { entity?: EntityRecord; name?: string } }) =>
            resolveEntityTitle(params.data?.entity ?? {}, params.data?.name ?? "Entity"),
        },
        itemStyle: { color: "#6275bf" },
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
    color: ["#6275bf", "#9bc77b", "#f4cd67", "#eb7672"],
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
    grid: { top: "25%", right: 12, bottom: 24, left: 36 },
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

export function HomeAnalyticsSection({ data }: HomeAnalyticsSectionProps) {
  const router = useRouter();
  const [percentMode, setPercentMode] = useState(false);
  const [entityTab, setEntityTab] = useState<"sites" | "brands">("sites");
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

  const itemOption = buildPopularPieOption("Popular Items (Top 10)", data.items);
  const siteOption = buildPopularBarOption("Popular Sites", data.sites);
  const brandOption = buildPopularBarOption("Popular Brands", data.brands);
  const inflationOption = buildInflationLineOption(data.inflationSeries, percentMode);
  const panelClass =
    "rounded-[3px] border border-[#c9f2ef] bg-white shadow-[0_0_10px_rgba(201,242,239,0.9)]";
  const panelInsetClass = "px-6 py-5";

  return (
    <section className="space-y-6">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_52rem]">
        <div className="space-y-8">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={`${panelClass} ${panelInsetClass} min-h-[8rem]`}>
              <p className="text-[0.95rem] font-medium text-[#8c8c8c]">
                Updates <span className="font-semibold">(Last 30 days)</span>
              </p>
              <p className="mt-5 text-[2.2rem] font-medium text-[#4c8d24]">
                {ratingPercent >= 0 ? "↑" : "↓"} {formatSignedPercent(ratingPercent)}
              </p>
            </div>
            <div className="grid gap-4">
              <div className={`${panelClass} ${panelInsetClass} min-h-[8rem]`}>
                <p className="text-[0.95rem] font-medium text-[#8c8c8c]">
                  News + Item Updates <span className="font-semibold">(Last 30 days)</span>
                </p>
                <p className="mt-5 text-[2.1rem] font-medium text-[#4c8d24]">
                  {combinedCurrent}
                </p>
                <p className="mt-2 text-sm font-medium text-[#4c8d24]">
                  {combinedPercent >= 0 ? "↑" : "↓"} {formatSignedPercent(combinedPercent)} vs previous 30 days
                </p>
                <p className="mt-1 text-sm text-[#8c8c8c]">
                  News {newsUpdates.current} • Items {itemUpdates.current}
                </p>
              </div>
            </div>
          </div>

          <div className={`${panelClass} p-6`}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 className="text-[0.95rem] font-medium text-[#8c8c8c]">
                  Consumer Price Index <br className="hidden sm:block" />
                  <span>(Inflation)</span>
                </h2>
                <div className="flex items-center gap-2 text-sm text-[#b0b0b0]">
                  <Switch checked={percentMode} onChange={setPercentMode} />
                  <span>{percentMode ? "percent" : "value"}</span>
                </div>
                <a
                  href="https://www.bls.gov/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-[#5eb7c0] underline"
                >
                  Source: U.S. BUREAU OF LABOR STATISTICS
                </a>
              </div>
            </div>
            <div className="mt-3">
              <EChartsSurface
                option={inflationOption}
                height={300}
                emptyMessage="Inflation data is not available right now."
              />
            </div>
          </div>

          <div className={`${panelClass} p-6`}>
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
          </div>

          <div className={`${panelClass} overflow-hidden`}>
            <div className="px-6 pt-6">
              <h2 className="text-[0.95rem] font-medium text-[#8c8c8c]">
                Nearing Events
                {data.events.length > 0 ? null : (
                  <span className="font-semibold">
                    {" "}({buildEventDateRange(NEARING_EVENTS_RANGE)})
                  </span>
                )}
              </h2>
            </div>
            {data.events.length > 0 ? (
              <div className="relative h-64">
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
                        className="flex h-64 flex-col justify-center bg-white px-8 text-center transition hover:bg-[#f7fbfb]"
                      >
                        <h3 className="text-2xl font-medium text-slate-700 underline decoration-[#b6e7e4] decoration-[1.5px] underline-offset-4">
                          {title}
                        </h3>
                        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600">
                          {summary}
                        </p>
                        {dateRange ? (
                          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#007c83]">
                            {dateRange}
                          </p>
                        ) : null}
                      </Link>
                    );
                  })}
                </Carousel>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center px-6 py-10 text-center">
                <div className="text-6xl text-slate-300">Zz</div>
                <div className="mt-3 text-[1.05rem] text-slate-700">No Event Available</div>
              </div>
            )}
          </div>

          <div className={`${panelClass} p-9`}>
            <div className="flex flex-wrap justify-center gap-12">
              <Link
                href="/analytics"
                className="min-w-[8.75rem] border border-[#d8d8d8] bg-[#fafafa] px-5 py-3 text-center text-[1.05rem] font-medium text-[#b1b1b1] transition hover:border-[#c7c7c7] hover:text-[#8d8d8d]"
              >
                Analytics
              </Link>
              <Link
                href="/event-list"
                className="min-w-[8.75rem] border border-[#d8d8d8] bg-[#fafafa] px-5 py-3 text-center text-[1.05rem] font-medium text-[#b1b1b1] transition hover:border-[#c7c7c7] hover:text-[#8d8d8d]"
              >
                Calendar
              </Link>
              <Link
                href="/settings"
                className="min-w-[8.75rem] border border-[#d8d8d8] bg-[#fafafa] px-5 py-3 text-center text-[1.05rem] font-medium text-[#b1b1b1] transition hover:border-[#c7c7c7] hover:text-[#8d8d8d]"
              >
                Settings
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className={`${panelClass} p-6`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[0.95rem] font-medium text-[#8c8c8c]">
                  Popular News <span className="font-semibold">(Top 10 news user visited in last 3 days)</span>
                </h2>
              </div>
            </div>

            {data.news.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-100">
                {data.news.slice(0, 3).map((item, index) => {
                  const id = resolveEntityId(item, `news-${index + 1}`);
                  const title = resolveEntityTitle(item, `News ${index + 1}`);
                  const count = toNumber(item.count);
                  const date = formatRelativeDate(resolveEntityDate(item));
                  const image = resolveEntityImage(item);
                  const price = formatPrice(item.price);
                  const shipping = formatPrice(item.shipping);
                  const rating = toRating(item.rating);

                  return (
                    <Link
                      key={id}
                      href={`/news-detail/${encodeURIComponent(id)}`}
                      className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto_auto] items-center gap-4 py-4 transition hover:bg-[#fbffff]"
                    >
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden border border-slate-100 bg-slate-50">
                        {image ? (
                          <Image
                            src={image}
                            alt={title}
                            width={40}
                            height={40}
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
                        <h3 className="truncate text-[1rem] font-medium text-slate-700">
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
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 text-[#4f9ea3]">
                        <span className="text-sm">◕</span>
                        <span className="text-sm font-medium text-slate-600">
                          {count}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
                No popular news data is available yet.
              </div>
            )}
          </div>

          <div className={`${panelClass} p-6`}>
            <Tabs
              activeKey={entityTab}
              onChange={(value) => setEntityTab(value as "sites" | "brands")}
              items={[
                {
                  key: "sites",
                  label: "Popular Sites (Last 30 days)",
                  children: (
                    <EChartsSurface
                      option={siteOption}
                      height={300}
                      emptyMessage="Popular site data is not available yet."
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
                          router.push(`/site-detail/${resolveEntityId(target)}`);
                        }
                      }}
                    />
                  ),
                },
                {
                  key: "brands",
                  label: "Popular Brands (Last 30 days)",
                  children: (
                    <EChartsSurface
                      option={brandOption}
                      height={300}
                      emptyMessage="Popular brand data is not available yet."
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
                          router.push(`/brand-detail/${resolveEntityId(target)}`);
                        }
                      }}
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
