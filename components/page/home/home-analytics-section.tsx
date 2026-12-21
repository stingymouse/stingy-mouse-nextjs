"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel } from "antd";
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

import {
  ModernChartSurface,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import { HomeMacroDashboard } from "@/components/page/home/home-macro-dashboard";
import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import {
  AnalyticsChartCard,
  extractChartPointEntity,
} from "@/components/page/shared/analytics-primitives";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import type { HomeMacroSnapshot } from "@/lib/macro-data";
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
  macro?: HomeMacroSnapshot | null;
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

function toRatingCount(value: unknown) {
  if (typeof value === "object" && value && "_count" in value) {
    const count = (value as { _count?: unknown })._count;
    if (typeof count === "number") {
      return count;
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

  const diffDays = Math.round((date.getTime() - Date.now()) / 86_400_000);
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), { numeric: "auto" });

  if (absDays >= 365) return formatter.format(Math.round(diffDays / 365), "year");
  if (absDays >= 30) return formatter.format(Math.round(diffDays / 30), "month");
  if (absDays >= 7) return formatter.format(Math.round(diffDays / 7), "week");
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
  fallbackItem: string,
): ModernChartOption | null {
  const ranked = sortByCount(items).slice(0, 10);

  if (!ranked.length) {
    return null;
  }

  return {
    chart: "pie",
    innerRadius: 0.58,
    data: ranked.map((item, index) => ({
      id: resolveEntityId(item, `popular-item-${index}`),
      label: buildCompactPieLabel(resolveEntityTitle(item, fallbackItem)),
      fullName: resolveEntityTitle(item, fallbackItem),
      value: toNumber(item.count),
      entity: item,
    })),
  };
}

function buildPopularBarOption(
  items: EntityRecord[],
  fallbackEntity: string,
): ModernChartOption | null {
  const ranked = sortByCount(items).slice(0, 8);

  if (!ranked.length) {
    return null;
  }

  return {
    chart: "bar",
    layout: "horizontal",
    indexBy: "name",
    keys: ["views"],
    data: ranked.map((item) => {
      const label = resolveEntityTitle(item, fallbackEntity);
      const rating = toRating(item.rating);

      return {
        name: label.length > 16 ? `${label.slice(0, 15)}…` : label,
        views: toNumber(item.count),
        rating: rating ?? 0,
        entity: item,
      };
    }),
  };
}

function buildActivityMomentumOption(
  newsUpdates: { current: number; previous: number },
  itemUpdates: { current: number; previous: number },
  ratingUpdates: { current: number; previous: number },
  labels: { news: string; items: string; ratings: string },
): ModernChartOption | null {
  const totalActivity =
    newsUpdates.current +
    newsUpdates.previous +
    itemUpdates.current +
    itemUpdates.previous +
    ratingUpdates.current +
    ratingUpdates.previous;

  if (totalActivity === 0) {
    return null;
  }

  return {
    chart: "bar",
    groupMode: "grouped",
    indexBy: "channel",
    keys: ["Current 30d", "Prior 30d"],
    yTitle: "Updates",
    data: [
      {
        channel: labels.news,
        "Current 30d": newsUpdates.current,
        "Prior 30d": newsUpdates.previous,
      },
      {
        channel: labels.items,
        "Current 30d": itemUpdates.current,
        "Prior 30d": itemUpdates.previous,
      },
      {
        channel: labels.ratings,
        "Current 30d": ratingUpdates.current,
        "Prior 30d": ratingUpdates.previous,
      },
    ],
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

export function PostDealCta({ label }: { label: string }) {
  const auth = useAuth();

  if (!auth.user) {
    return null;
  }

  return (
    <AppButtonLink
      href="/entity-create"
      size="large"
      icon={<PlusOutlined aria-hidden="true" className="text-xs" />}
    >
      {label}
    </AppButtonLink>
  );
}

export function HomeAnalyticsSection({
  data,
  macro = null,
}: HomeAnalyticsSectionProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getAppMessages(locale).home;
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
  const rankedItems = sortByCount(data.items);
  const rankedNews = sortByCount(data.news);
  const usingRecentNewsFallback =
    rankedNews.length > 0 &&
    rankedNews.every((item) => resolveEntityCount(item) === null);
  const topBrand = rankedBrands[0] ?? null;
  const topSite = rankedSites[0] ?? null;
  const featuredEvent = data.events[0] ?? null;

  const itemOption = buildPopularPieOption(
    data.items,
    messages.itemPulse.fallbackItem,
  );
  const siteOption = buildPopularBarOption(data.sites, messages.topStore);
  const brandOption = buildPopularBarOption(data.brands, messages.topBrand);
  const momentumOption = buildActivityMomentumOption(
    newsUpdates,
    itemUpdates,
    ratingUpdates,
    {
      news: messages.metrics.newsUpdates,
      items: messages.metrics.itemUpdates,
      ratings: messages.metrics.ratingsActivity,
    },
  );

  return (
    <section className="space-y-8">
      <PageIntro
        title={messages.title}
        description={messages.subtitle}
        actions={
          <>
            <AppButtonLink href="/news-list" type="primary" size="large">
              {messages.ctaBrowseDeals}
            </AppButtonLink>
            <PostDealCta label={messages.ctaPostDeal} />
            <AppButtonLink
              href="/watch"
              size="large"
              icon={
                <BellOutlined
                  aria-hidden="true"
                  className="text-xs text-[var(--sm-link)]"
                />
              }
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
          value={
            topBrand
              ? resolveEntityTitle(topBrand, messages.topBrand)
              : messages.metrics.noActivity
          }
          detail={
            topBrand
              ? `${toNumber(topBrand.count).toLocaleString()} ${messages.metrics.views}`
              : messages.metrics.noActivity
          }
          icon={<StarOutlined aria-hidden="true" className="text-xs" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(21rem,0.8fr)] xl:items-stretch">
        <AnalyticsChartCard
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
          className="h-full"
          controls={
            <Link
              href="/news-list"
              data-nav-link="true"
              className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              {messages.viewAll} →
            </Link>
          }
        >
          {rankedNews.length > 0 ? (
            <div className="space-y-2.5">
              {rankedNews.slice(0, 6).map((item, index) => {
                const id = resolveEntityId(item, `news-${index + 1}`);
                const title = resolveEntityTitle(item, `News ${index + 1}`);
                const date = formatRelativeDate(resolveEntityDate(item), locale);
                const image = resolveEntityImage(item);
                const price = formatPrice(item.price, locale);
                const formalPrice = formatPrice(item.formal_price, locale);
                const shipping = formatPrice(item.shipping, locale);
                const savingsPct = computeSavingsPercent(
                  item.price,
                  item.formal_price,
                );
                const rating = toRating(item.rating);
                const ratingCount = toRatingCount(item.rating);

                return (
                  <Link
                    key={id}
                    href={`/news-detail/${encodeURIComponent(id)}`}
                    className="group grid gap-3.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/55 p-3 transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] md:grid-cols-[3.75rem_minmax(0,1fr)_auto] md:items-center"
                  >
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
                      <EntityImage
                        src={image}
                        alt={title}
                        fill
                        sizes="56px"
                        unoptimized
                        className="object-cover transition duration-300 group-hover:scale-[1.04]"
                        fallback={
                          <span className="text-[0.65rem] uppercase tracking-[0.1em] text-[var(--sm-text-muted)]">
                            {messages.attentionBoard.noImage}
                          </span>
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {savingsPct ? (
                          <span className="rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[10px] font-bold text-[var(--sm-accent-emerald)]">
                            -{savingsPct}%
                          </span>
                        ) : null}
                        <h3 className="truncate text-[0.95rem] font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
                          {title}
                        </h3>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--sm-text-muted)]">
                        {date ? (
                          <span>
                            {messages.attentionBoard.postedPrefix} {date}
                          </span>
                        ) : null}
                        {rating !== null ? (
                          <MouseRatingDisplay
                            value={rating}
                            count={ratingCount}
                            simple
                            className="text-xs"
                          />
                        ) : null}
                      </div>
                    </div>
                    <div className="sm-numeral text-left md:text-right">
                      {price ? (
                        <div>
                          <span className="text-sm font-bold text-[var(--sm-text)]">
                            {price}
                          </span>
                          {formalPrice ? (
                            <span className="ml-1.5 text-xs text-[var(--sm-text-muted)] line-through">
                              {formalPrice}
                            </span>
                          ) : null}
                          {shipping ? (
                            <p className="text-[11px] text-[var(--sm-text-muted)]">
                              + {shipping}
                            </p>
                          ) : null}
                        </div>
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
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={messages.itemPulse.eyebrow}
          title={messages.itemPulse.title}
          description={messages.itemPulse.description}
          className="h-full"
        >
          <div className="flex flex-1 flex-col justify-between gap-4">
            <ModernChartSurface
              option={itemOption}
              height={290}
              emptyMessage={messages.itemPulse.noData}
              onPointClick={(params) => {
                const target = extractChartPointEntity(params);
                if (target) {
                  router.push(`/item-detail/${resolveEntityId(target)}`);
                }
              }}
            />

            {rankedItems.length > 0 ? (
              <div className="border-t border-[var(--sm-border-subtle)] pt-3.5">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  Top Tracked Items
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {rankedItems.slice(0, 5).map((item, index) => {
                    const id = resolveEntityId(item, `top-item-${index}`);
                    const label = buildCompactPieLabel(
                      resolveEntityTitle(item, messages.itemPulse.fallbackItem),
                    );
                    return (
                      <Link
                        key={id}
                        href={`/item-detail/${encodeURIComponent(id)}`}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)] hover:text-[var(--sm-link)]"
                      >
                        <span className="truncate">{label}</span>
                        <span className="sm-numeral shrink-0 text-[11px] font-bold text-[var(--sm-link)]">
                          {toNumber(item.count).toLocaleString()}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={messages.trafficSplit.eyebrow}
          title={
            entityTab === "brands"
              ? messages.trafficSplit.brandsTitle
              : messages.trafficSplit.sitesTitle
          }
          description={messages.trafficSplit.description}
          className="h-full"
          controls={
            <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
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
          <ModernChartSurface
            option={entityTab === "brands" ? brandOption : siteOption}
            height={300}
            emptyMessage={
              entityTab === "brands"
                ? messages.trafficSplit.noBrandData
                : messages.trafficSplit.noSiteData
            }
            onPointClick={(params) => {
              const target = extractChartPointEntity(params);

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
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="30-Day Momentum"
          title="Community Activity Comparison"
          description="Current 30-day deal posts, item updates, and ratings compared with the prior 30-day window."
          className="h-full"
        >
          <ModernChartSurface
            option={momentumOption}
            height={300}
            emptyMessage="Community activity comparisons will appear once recent updates are recorded."
          />
        </AnalyticsChartCard>
      </div>

      <HomeMacroDashboard
        macro={macro}
        backendInflationSeries={data.inflationSeries}
        macroCopy={messages.macroContext}
      />

      <AnalyticsChartCard
        eyebrow={messages.calendarWatch.eyebrow}
        title={messages.calendarWatch.title}
        description={messages.calendarWatch.description}
        controls={
          <Link
            href="/event-list"
            data-nav-link="true"
            className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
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
                const title = resolveEntityTitle(
                  event,
                  `${messages.calendarWatch.eventBadge} ${index + 1}`,
                );
                const summary =
                  resolveEntityDescription(event) ??
                  messages.calendarWatch.fallbackSummary;
                const dateRange = buildEventDateRange(event, locale);

                return (
                  <Link
                    key={id}
                    href="/event-list"
                    className="flex min-h-56 flex-col justify-center px-8 py-8 text-center transition hover:bg-[var(--sm-surface-tint)]"
                  >
                    <div className="mx-auto inline-flex items-center gap-2 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
                      <span>{messages.calendarWatch.eventBadge}</span>
                      {dateRange ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{dateRange}</span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="mt-3 text-2xl font-bold text-[var(--sm-text)] sm:text-3xl">
                      {title}
                    </h3>
                    <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-7 text-[var(--sm-text-secondary)]">
                      {summary}
                    </p>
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
      </AnalyticsChartCard>
    </section>
  );
}
