"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel, Switch } from "antd";
import { useState } from "react";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { CHART_COLOR_SEQUENCE, STINGYMOUSE_PALETTE } from "@/lib/theme-tokens";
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

function formatPrice(value: unknown, locale: SupportedLocale) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function formatRelativeDate(value: unknown, locale: SupportedLocale) {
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
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), { numeric: "auto" });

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

function buildPopularPieOption(
  items: EntityRecord[],
  locale: SupportedLocale,
  messages: {
    fallbackItem: string;
    viewsSuffix: string;
  },
) {
  const ranked = sortByCount(items).slice(0, 10);

  if (!ranked.length) {
    return null;
  }

  return {
    color: [...CHART_COLOR_SEQUENCE],
    tooltip: {
      trigger: "item",
      formatter: (params: {
        data?: { fullName?: string; value?: number };
        name?: string;
        value?: number;
      }) => {
        const label = params.data?.fullName ?? params.name ?? messages.fallbackItem;
        const value =
          typeof params.data?.value === "number"
            ? params.data.value
            : typeof params.value === "number"
              ? params.value
              : 0;

        return `<strong>${label}</strong><br/>${value.toLocaleString(locale)} ${messages.viewsSuffix}`;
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
          name: buildCompactPieLabel(resolveEntityTitle(item, messages.fallbackItem)),
          fullName: resolveEntityTitle(item, messages.fallbackItem),
          value: toNumber(item.count),
          entity: item,
        })),
      },
    ],
  };
}

function buildPopularBarOption(
  title: string,
  items: EntityRecord[],
  locale: SupportedLocale,
  messages: {
    fallbackEntity: string;
    viewsSuffix: string;
  },
) {
  const ranked = sortByCount(items).slice(0, 8);

  if (!ranked.length) {
    return null;
  }

  const ordered = [...ranked].reverse();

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
          `<strong>${resolveEntityTitle(entity, messages.fallbackEntity)}</strong>`,
          `${first.data.value.toLocaleString(locale)} ${messages.viewsSuffix}`,
          rating !== null ? `Rating: ${rating.toFixed(2)}` : null,
        ]
          .filter(Boolean)
          .join("<br/>");
      },
    },
    grid: { top: 8, right: 20, bottom: 20, left: 108, containLabel: false },
    xAxis: {
      type: "value",
      axisLabel: { color: "#64748b", fontSize: 11 },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: ordered.map((item) => {
        const label = resolveEntityTitle(item, messages.fallbackEntity);
        return label.length > 16 ? `${label.slice(0, 15)}…` : label;
      }),
      axisLabel: { color: "#334155", fontSize: 12, fontWeight: 500 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#d8eded" } },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 22,
        data: ordered.map((item) => ({
          value: toNumber(item.count),
          entity: item,
          name: resolveEntityTitle(item, messages.fallbackEntity),
        })),
        showBackground: true,
        backgroundStyle: {
          color: "rgba(180, 214, 214, 0.18)",
          borderRadius: [0, 6, 6, 0],
        },
        itemStyle: {
          color: STINGYMOUSE_PALETTE.brand500,
          borderRadius: [0, 4, 4, 0],
        },
      },
    ],
  };
}

function buildInflationLineOption(
  series: EntityRecord[],
  percentMode: boolean,
  fallbackName: string,
) {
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
            : fallbackName,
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

function buildEventDateRange(event: EntityRecord, locale: SupportedLocale) {
  const formatShortDate = (value: unknown) => {
    if (typeof value !== "string") {
      return null;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat(locale, {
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
    <div className="sm-card overflow-visible">
      <div className="border-b border-[var(--sm-border)] px-6 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[var(--sm-link)]">
              {eyebrow}
            </p>
            <h2 className="mt-1.5 text-lg font-semibold text-[var(--sm-text)] sm:text-xl">
              {title}
            </h2>
            {description ? (
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[var(--sm-text-secondary)]">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  accent = "teal",
}: MetricCardProps) {
  const accentColor =
    accent === "lime"
      ? "var(--sm-accent-emerald)"
      : accent === "blue"
        ? "var(--sm-accent-indigo)"
        : "var(--sm-brand-500)";

  return (
    <div
      style={{ borderTopColor: accentColor, borderTopWidth: "3px" }}
      className="sm-card p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--sm-shadow-hover)]"
    >
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
        {label}
      </p>
      <p
        style={{ color: accentColor }}
        className="mt-3 truncate text-2xl font-bold tracking-tight sm:text-[1.75rem]"
      >
        {value}
      </p>
      {detail ? (
        <p className="mt-2.5 text-xs font-medium text-[var(--sm-text-muted)]">
          {detail}
        </p>
      ) : null}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-9 text-sm leading-7 text-[var(--sm-text-secondary)]">
      {message}
    </div>
  );
}

export function HomeAnalyticsSection({ data }: HomeAnalyticsSectionProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getAppMessages(locale).home;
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

  const itemOption = buildPopularPieOption(data.items, locale, {
    fallbackItem: messages.itemPulse.fallbackItem,
    viewsSuffix: messages.itemPulse.viewsSuffix,
  });
  const siteOption = buildPopularBarOption(messages.topStore, data.sites, locale, {
    fallbackEntity: messages.topStore,
    viewsSuffix: messages.metrics.views,
  });
  const brandOption = buildPopularBarOption(messages.topBrand, data.brands, locale, {
    fallbackEntity: messages.topBrand,
    viewsSuffix: messages.metrics.views,
  });
  const inflationOption = buildInflationLineOption(
    data.inflationSeries,
    percentMode,
    messages.macroContext.seriesFallback,
  );

  return (
    <section className="space-y-6">
      <PageIntro
        title={messages.title}
        description={messages.subtitle}
        subtitle={
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <AppButtonLink href="/news-list" type="primary" size="large">
              {messages.ctaBrowseDeals}
            </AppButtonLink>
            <AppButtonLink href="/entity-create" size="large">
              {messages.ctaPostDeal}
            </AppButtonLink>
            <AppButtonLink href="/watch" size="large">
              {messages.ctaPriceWatch}
            </AppButtonLink>
          </div>
        }
        className={heroBackgroundClass}
        aside={
          <div className="w-full max-w-sm rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[var(--sm-link)]">
              {messages.liveLeaders}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  {messages.topBrand}
                </p>
                {topBrand ? (
                  <Link
                    href={`/brand-detail/${resolveEntityId(topBrand)}`}
                    className="mt-1 block truncate text-base font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                  >
                    {resolveEntityTitle(topBrand, messages.topBrand)}
                  </Link>
                ) : (
                  <p className="mt-1 text-xs text-[var(--sm-text-muted)]">{messages.noBrandActivity}</p>
                )}
              </div>
              <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  {messages.upcomingEvent}
                </p>
                {featuredEvent ? (
                  <Link
                    href="/event-list"
                    className="mt-1 block truncate text-base font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                  >
                    {resolveEntityTitle(featuredEvent, messages.upcomingEvent)}
                  </Link>
                ) : (
                  <p className="mt-1 text-xs text-[var(--sm-text-muted)]">{messages.noEventScheduled}</p>
                )}
                {featuredEvent && buildEventDateRange(featuredEvent, locale) ? (
                  <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--sm-link)]">
                    {buildEventDateRange(featuredEvent, locale)}
                  </p>
                ) : null}
              </div>
              <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5 sm:col-span-2">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  {messages.topStore}
                </p>
                {topSite ? (
                  <Link
                    href={`/site-detail/${resolveEntityId(topSite)}`}
                    className="mt-1 block truncate text-base font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                  >
                    {resolveEntityTitle(topSite, messages.topStore)}
                  </Link>
                ) : (
                  <p className="mt-1 text-xs text-[var(--sm-text-muted)]">{messages.noSiteActivity}</p>
                )}
              </div>
            </div>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label={messages.metrics.ratingsActivity}
          value={`${ratingPercent >= 0 ? "↑" : "↓"} ${formatSignedPercent(ratingPercent)}`}
          detail={messages.metrics.ratingsComparison}
          accent="lime"
        />
        <MetricCard
          label={messages.metrics.newsUpdates}
          value={newsUpdates.current.toLocaleString()}
          detail={`${combinedPercent >= 0 ? messages.metrics.up : messages.metrics.down} ${formatSignedPercent(Math.abs(combinedPercent))}`}
          accent="teal"
        />
        <MetricCard
          label={messages.metrics.itemUpdates}
          value={itemUpdates.current.toLocaleString()}
          detail={messages.metrics.last30d}
          accent="blue"
        />
        <MetricCard
          label={messages.metrics.mostViewedBrand}
          value={topBrand ? resolveEntityTitle(topBrand, messages.topBrand) : messages.metrics.noActivity}
          detail={
            topBrand
              ? `${toNumber(topBrand.count).toLocaleString()} ${messages.metrics.views}`
              : messages.metrics.noActivity
          }
          accent="teal"
        />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)]">
        <div className="space-y-8">
          <SectionCard
            eyebrow={messages.attentionBoard.eyebrow}
            title={
              usingRecentNewsFallback
                ? messages.attentionBoard.latestNewsTitle
                : messages.attentionBoard.popularNewsTitle
            }
            description={
              usingRecentNewsFallback
                ? messages.attentionBoard.latestNewsDescription
                : messages.attentionBoard.popularNewsDescription
            }
            action={
              <Link
                href="/news-list"
                data-nav-link="true"
                className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
              >
                {messages.viewAll} →
              </Link>
            }
          >
            {rankedNews.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {rankedNews.slice(0, 6).map((item, index) => {
                  const id = resolveEntityId(item, `news-${index + 1}`);
                  const title = resolveEntityTitle(item, `News ${index + 1}`);
                  const date = formatRelativeDate(resolveEntityDate(item), locale);
                  const image = resolveEntityImage(item);
                  const price = formatPrice(item.price, locale);
                  const shipping = formatPrice(item.shipping, locale);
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
                            {messages.attentionBoard.noImage}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[1.02rem] font-semibold text-slate-800">
                          {title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                          {date ? <span>{messages.attentionBoard.postedPrefix} {date}</span> : null}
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
                          <span className="text-sm text-slate-400">{messages.attentionBoard.noPrice}</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState message={messages.attentionBoard.noData} />
            )}
          </SectionCard>

          <SectionCard
            eyebrow={messages.trafficSplit.eyebrow}
            title={entityTab === "brands" ? messages.trafficSplit.brandsTitle : messages.trafficSplit.sitesTitle}
            description={messages.trafficSplit.description}
            action={
              <div className="inline-flex rounded-full border border-[#d5ece9] bg-[#f5fbfb] p-1">
                {[
                  { key: "brands", label: messages.trafficSplit.tabs.brands },
                  { key: "sites", label: messages.trafficSplit.tabs.sites },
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
                  ? messages.trafficSplit.noBrandData
                  : messages.trafficSplit.noSiteData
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
            eyebrow={messages.itemPulse.eyebrow}
            title={messages.itemPulse.title}
            description={messages.itemPulse.description}
          >
            <EChartsSurface
              option={itemOption}
              height={360}
              emptyMessage={messages.itemPulse.noData}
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
            eyebrow={messages.macroContext.eyebrow}
            title={messages.macroContext.title}
            description={messages.macroContext.description}
            action={
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="flex items-center gap-2 rounded-full border border-[#d8eded] bg-[#f6fbfb] px-3 py-2">
                  <Switch checked={percentMode} onChange={setPercentMode} />
                  <span>{percentMode ? messages.macroContext.percent : messages.macroContext.value}</span>
                </div>
                <a
                  href="https://www.bls.gov/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#007c83] underline"
                >
                  {messages.macroContext.blsSource}
                </a>
              </div>
            }
          >
            <EChartsSurface
              option={inflationOption}
              height={300}
              emptyMessage={messages.macroContext.noData}
            />
          </SectionCard>
        </div>
      </div>

      <SectionCard
        eyebrow={messages.calendarWatch.eyebrow}
        title={messages.calendarWatch.title}
        description={messages.calendarWatch.description}
        action={
          <Link
            href="/event-list"
            data-nav-link="true"
            className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
          >
            {messages.viewCalendar} →
          </Link>
        }
      >
        {data.events.length > 0 ? (
          <div className="relative overflow-hidden rounded-[1.5rem] border border-[#e3f2f1] bg-white">
            <Carousel
              autoplay={data.events.length > 1}
              autoplaySpeed={8000}
              arrows={data.events.length > 1}
              dots={data.events.length > 1}
            >
              {data.events.map((event, index) => {
                const id = resolveEntityId(event, `event-${index + 1}`);
                const title = resolveEntityTitle(event, `${messages.calendarWatch.eventBadge} ${index + 1}`);
                const summary =
                  resolveEntityDescription(event) ??
                  messages.calendarWatch.fallbackSummary;
                const dateRange = buildEventDateRange(event, locale);

                return (
                  <Link
                    key={id}
                    href="/event-list"
                    className="flex min-h-72 flex-col justify-center bg-[radial-gradient(circle_at_top,rgba(232,250,249,0.9),transparent_46%),linear-gradient(180deg,#ffffff,#f8fcfc)] px-8 py-10 text-center transition hover:bg-[#f7fbfb]"
                  >
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#007c83]">
                      {messages.calendarWatch.eventBadge}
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
            message={`${messages.calendarWatch.noEventsActivePrefix} (${buildEventDateRange(
              NEARING_EVENTS_RANGE,
              locale,
            )}).`}
          />
        )}
      </SectionCard>

    </section>
  );
}
