"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel, Switch } from "antd";
import {
  BellOutlined,
  CalendarOutlined,
  InboxOutlined,
  PlusOutlined,
  ReadOutlined,
  RiseOutlined,
  ShopOutlined,
  StarOutlined,
  TagOutlined,
} from "@ant-design/icons";
import { useState } from "react";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useLocale } from "@/components/providers/locale-provider";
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
  icon: React.ReactNode;
  accent?: "brand" | "emerald" | "ocean" | "amber";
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

function stripTrailingParenthetical(title: string) {
  const trimmed = title.trimEnd();
  if (!trimmed.endsWith(")")) {
    return trimmed;
  }

  const openIndex = trimmed.lastIndexOf("(");
  if (openIndex === -1) {
    return trimmed;
  }

  return trimmed.slice(0, openIndex).trimEnd();
}

function buildCompactPieLabel(title: string) {
  const withoutTrailingParens = stripTrailingParenthetical(title).trim();
  const compact =
    withoutTrailingParens.length > 0 ? withoutTrailingParens : title.trim();

  return compact
    .split("/")
    .map((part) => part.trim())
    .join("/")
    .replaceAll(/\s+/g, " ")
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
        radius: ["36%", "62%"],
        center: ["50%", "50%"],
        avoidLabelOverlap: true,
        minShowLabelAngle: 0,
        itemStyle: {
          borderColor: "#ffffff",
          borderWidth: 2,
          borderRadius: 4,
        },
        label: {
          position: "outer",
          alignTo: "edge",
          edgeDistance: 4,
          bleedMargin: 6,
          distanceToLabelLine: 6,
          width: 112,
          overflow: "break",
          lineHeight: 16,
          fontSize: 11,
          color: "#345158",
        },
        labelLine: {
          length: 24,
          length2: 24,
          maxSurfaceAngle: 80,
          smooth: 0.15,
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
  _title: string,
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
      axisLabel: { color: "#536d73", fontSize: 11 },
      splitLine: { lineStyle: { color: "#e5f0f0" } },
    },
    yAxis: {
      type: "category",
      data: ordered.map((item) => {
        const label = resolveEntityTitle(item, messages.fallbackEntity);
        return label.length > 16 ? `${label.slice(0, 15)}…` : label;
      }),
      axisLabel: { color: "#345158", fontSize: 12, fontWeight: 500 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#d5e4e5" } },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 20,
        data: ordered.map((item) => ({
          value: toNumber(item.count),
          entity: item,
          name: resolveEntityTitle(item, messages.fallbackEntity),
        })),
        showBackground: true,
        backgroundStyle: {
          color: "rgba(0, 179, 179, 0.08)",
          borderRadius: [0, 4, 4, 0],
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
    color: [...CHART_COLOR_SEQUENCE.slice(0, 4)],
    tooltip: {
      trigger: "axis",
      valueFormatter: (value: number) =>
        percentMode ? `${value.toFixed(2)}%` : value.toFixed(2),
    },
    legend: {
      top: 0,
      data: lines.map((line) => line.name),
      textStyle: { color: "#536d73" },
    },
    grid: { top: "24%", right: 12, bottom: 24, left: 36 },
    xAxis: {
      type: "time",
      axisLabel: { color: "#536d73" },
      splitLine: { lineStyle: { color: "#edf5f5" } },
    },
    yAxis: {
      type: "value",
      scale: true,
      axisLabel: {
        color: "#536d73",
        formatter: (value: number) => (percentMode ? `${value}%` : `${value}`),
      },
      splitLine: { lineStyle: { color: "#e5f0f0" } },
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

    return new Intl.DateTimeFormat(getIntlLocale(locale), {
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const start = formatShortDate(event.start_time);
  const end = formatShortDate(event.end_time);

  if (start && end) {
    return `${start} – ${end}`;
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
    <div className="sm-card flex h-full flex-col overflow-visible">
      <div className="border-b border-[var(--sm-border)] px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {eyebrow}
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[var(--sm-text)]">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--sm-text-secondary)]">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center p-5 sm:p-6">{children}</div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  accent = "brand",
}: MetricCardProps) {
  const accentColor =
    accent === "emerald"
      ? "var(--sm-accent-emerald)"
      : accent === "ocean"
        ? "var(--sm-accent-ocean)"
        : accent === "amber"
          ? "var(--sm-accent-amber)"
          : "var(--sm-link)";

  return (
    <div className="sm-card flex flex-col justify-between p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {label}
        </p>
        <span
          style={{ color: accentColor }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]"
        >
          {icon}
        </span>
      </div>
      <p
        style={{ color: accentColor }}
        className="sm-numeral mt-3 truncate text-2xl font-bold tracking-tight sm:text-[1.65rem]"
      >
        {value}
      </p>
      {detail ? (
        <p className="mt-2 text-xs font-medium text-[var(--sm-text-muted)]">
          {detail}
        </p>
      ) : null}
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
        actions={
          <>
            <AppButtonLink href="/news-list" type="primary" size="large">
              {messages.ctaBrowseDeals}
            </AppButtonLink>
            <AppButtonLink
              href="/entity-create"
              size="large"
              icon={<PlusOutlined aria-hidden="true" className="text-xs" />}
            >
              {messages.ctaPostDeal}
            </AppButtonLink>
            <AppButtonLink
              href="/watch"
              size="large"
              icon={<BellOutlined aria-hidden="true" className="text-xs text-[var(--sm-link)]" />}
            >
              {messages.ctaPriceWatch}
            </AppButtonLink>
          </>
        }
        aside={
          <div className="w-full max-w-sm rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-[var(--sm-border-subtle)] pb-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {messages.liveLeaders}
              </p>
              <span className="inline-flex h-2 w-2 rounded-full bg-[var(--sm-brand-500)]" />
            </div>
            <div className="mt-3 divide-y divide-[var(--sm-border-subtle)]">
              <div className="flex items-center gap-3 py-2.5 first:pt-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]">
                  <TagOutlined aria-hidden="true" className="text-xs" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {messages.topBrand}
                  </p>
                  {topBrand ? (
                    <Link
                      href={`/brand-detail/${resolveEntityId(topBrand)}`}
                      className="block truncate text-sm font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(topBrand, messages.topBrand)}
                    </Link>
                  ) : (
                    <p className="truncate text-xs text-[var(--sm-text-muted)]">
                      {messages.noBrandActivity}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]">
                  <ShopOutlined aria-hidden="true" className="text-xs" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {messages.topStore}
                  </p>
                  {topSite ? (
                    <Link
                      href={`/site-detail/${resolveEntityId(topSite)}`}
                      className="block truncate text-sm font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(topSite, messages.topStore)}
                    </Link>
                  ) : (
                    <p className="truncate text-xs text-[var(--sm-text-muted)]">
                      {messages.noSiteActivity}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 py-2.5 last:pb-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]">
                  <CalendarOutlined aria-hidden="true" className="text-xs" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {messages.upcomingEvent}
                  </p>
                  {featuredEvent ? (
                    <Link
                      href="/event-list"
                      className="block truncate text-sm font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(featuredEvent, messages.upcomingEvent)}
                    </Link>
                  ) : (
                    <p className="truncate text-xs text-[var(--sm-text-muted)]">
                      {messages.noEventScheduled}
                    </p>
                  )}
                  {featuredEvent && buildEventDateRange(featuredEvent, locale) ? (
                    <p className="mt-0.5 text-[11px] font-semibold text-[var(--sm-link)]">
                      {buildEventDateRange(featuredEvent, locale)}
                    </p>
                  ) : null}
                </div>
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
          icon={<RiseOutlined aria-hidden="true" className="text-xs" />}
          accent="emerald"
        />
        <MetricCard
          label={messages.metrics.newsUpdates}
          value={newsUpdates.current.toLocaleString()}
          detail={`${combinedPercent >= 0 ? messages.metrics.up : messages.metrics.down} ${formatSignedPercent(Math.abs(combinedPercent))}`}
          icon={<ReadOutlined aria-hidden="true" className="text-xs" />}
          accent="brand"
        />
        <MetricCard
          label={messages.metrics.itemUpdates}
          value={itemUpdates.current.toLocaleString()}
          detail={messages.metrics.last30d}
          icon={<InboxOutlined aria-hidden="true" className="text-xs" />}
          accent="ocean"
        />
        <MetricCard
          label={messages.metrics.mostViewedBrand}
          value={topBrand ? resolveEntityTitle(topBrand, messages.topBrand) : messages.metrics.noActivity}
          detail={
            topBrand
              ? `${toNumber(topBrand.count).toLocaleString()} ${messages.metrics.views}`
              : messages.metrics.noActivity
          }
          icon={<StarOutlined aria-hidden="true" className="text-xs" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] xl:items-stretch">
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
              className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              {messages.viewAll} →
            </Link>
          }
        >
          {rankedNews.length > 0 ? (
            <div className="divide-y divide-[var(--sm-border-subtle)]">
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
                    className="grid gap-4 rounded-[var(--sm-radius-md)] px-2 py-3.5 transition hover:bg-[var(--sm-surface-subtle)] md:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
                  >
                    <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]">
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
                        <span className="text-[0.65rem] uppercase tracking-[0.1em] text-[var(--sm-text-muted)]">
                          {messages.attentionBoard.noImage}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[0.98rem] font-semibold text-[var(--sm-text)]">
                        {title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--sm-text-muted)]">
                        {date ? <span>{messages.attentionBoard.postedPrefix} {date}</span> : null}
                        {rating !== null ? (
                          <span className="text-[var(--sm-link)]">
                            {"◔".repeat(Math.max(1, Math.min(5, Math.round(rating))))}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="sm-numeral text-right text-sm font-semibold text-[var(--sm-text)]">
                      {price ? (
                        <span>
                          {price}
                          {shipping ? ` + ${shipping}` : ""}
                        </span>
                      ) : (
                        <span className="text-xs font-normal text-[var(--sm-text-muted)]">
                          {messages.attentionBoard.noPrice}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyStateCard>{messages.attentionBoard.noData}</EmptyStateCard>
          )}
        </SectionCard>

        <SectionCard
          eyebrow={messages.itemPulse.eyebrow}
          title={messages.itemPulse.title}
          description={messages.itemPulse.description}
        >
          <EChartsSurface
            option={itemOption}
            height={320}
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
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] xl:items-stretch">
        <SectionCard
          eyebrow={messages.trafficSplit.eyebrow}
          title={entityTab === "brands" ? messages.trafficSplit.brandsTitle : messages.trafficSplit.sitesTitle}
          description={messages.trafficSplit.description}
          action={
            <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5">
              {[
                { key: "brands", label: messages.trafficSplit.tabs.brands },
                { key: "sites", label: messages.trafficSplit.tabs.sites },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setEntityTab(option.key as "sites" | "brands")}
                  className={[
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-3.5 py-1.5 text-xs font-semibold transition",
                    entityTab === option.key
                      ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                      : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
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
            height={300}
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

        <SectionCard
          eyebrow={messages.macroContext.eyebrow}
          title={messages.macroContext.title}
          description={messages.macroContext.description}
          action={
            <div className="flex items-center gap-3 text-xs text-[var(--sm-text-secondary)]">
              <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1.5">
                <Switch
                  size="small"
                  checked={percentMode}
                  onChange={setPercentMode}
                  aria-label={`${messages.macroContext.title}: ${percentMode ? messages.macroContext.percent : messages.macroContext.value}`}
                />
                <span className="font-medium">
                  {percentMode ? messages.macroContext.percent : messages.macroContext.value}
                </span>
              </div>
              <a
                href="https://www.bls.gov/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--sm-link)] hover:underline"
              >
                {messages.macroContext.blsSource}
              </a>
            </div>
          }
        >
          <EChartsSurface
            option={inflationOption}
            height={280}
            emptyMessage={messages.macroContext.noData}
          />
        </SectionCard>
      </div>

      <SectionCard
        eyebrow={messages.calendarWatch.eyebrow}
        title={messages.calendarWatch.title}
        description={messages.calendarWatch.description}
        action={
          <Link
            href="/event-list"
            data-nav-link="true"
            className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
          >
            {messages.viewCalendar} →
          </Link>
        }
      >
        {data.events.length > 0 ? (
          <div className="relative overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]">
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
                    className="flex min-h-64 flex-col justify-center px-8 py-9 text-center transition hover:bg-[var(--sm-surface-tint)]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sm-link)]">
                      {messages.calendarWatch.eventBadge}
                    </p>
                    <h3 className="mt-2.5 text-2xl font-bold text-[var(--sm-text)] sm:text-3xl">
                      {title}
                    </h3>
                    <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-[var(--sm-text-secondary)]">
                      {summary}
                    </p>
                    {dateRange ? (
                      <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                        {dateRange}
                      </p>
                    ) : null}
                  </Link>
                );
              })}
            </Carousel>
          </div>
        ) : (
          <EmptyStateCard>
            {`${messages.calendarWatch.noEventsActivePrefix} (${buildEventDateRange(
              NEARING_EVENTS_RANGE,
              locale,
            )}).`}
          </EmptyStateCard>
        )}
      </SectionCard>
    </section>
  );
}
