"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Carousel } from "antd";
import {
  BellOutlined,
  CalendarOutlined,
  FireOutlined,
  PlusOutlined,
  ReadOutlined,
  ShopOutlined,
  ShoppingOutlined,
  StarOutlined,
  TagOutlined,
} from "@ant-design/icons";
import { useMemo, useState } from "react";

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
  href?: string;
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
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), {
    numeric: "auto",
  });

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
  return [...items].sort(
    (left, right) => toNumber(right.count) - toNumber(left.count),
  );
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

  const normalized = compact
    .split("/")
    .map((part) => part.trim())
    .join("/")
    .replaceAll(/\s+/g, " ")
    .trim();

  return normalized.length > 18 ? `${normalized.slice(0, 17)}…` : normalized;
}

function buildPopularPieOption(
  items: EntityRecord[],
  fallbackItem: string,
): ModernChartOption | null {
  // Keep link labels crisp and skip tiny slivers (< 12°) so labels stay readable
  const ranked = sortByCount(items).slice(0, 7);

  if (!ranked.length) {
    return null;
  }

  return {
    chart: "pie",
    innerRadius: 0.56,
    enableArcLinkLabels: true,
    enableArcLabels: false,
    arcLinkLabelsSkipAngle: 12,
    enableLegend: false,
    data: ranked.map((item, index) => ({
      id: resolveEntityId(item, `popular-item-${index}`),
      label: buildCompactPieLabel(resolveEntityTitle(item, fallbackItem)),
      fullName: resolveEntityTitle(item, fallbackItem),
      value: toNumber(item.count),
      entity: item,
    })),
  };
}

function findBestSavingsDeal(news: EntityRecord[]): {
  id: string;
  title: string;
  savingsPct: number;
  price: number | null;
} | null {
  let best: {
    id: string;
    title: string;
    savingsPct: number;
    price: number | null;
  } | null = null;

  for (const item of news) {
    const pct = computeSavingsPercent(item.price, item.formal_price);
    if (pct !== null && (!best || pct > best.savingsPct)) {
      best = {
        id: resolveEntityId(item),
        title: resolveEntityTitle(item, "Featured Deal"),
        savingsPct: pct,
        price: typeof item.price === "number" ? item.price : null,
      };
    }
  }

  return best;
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
  href,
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

  const cardBody = (
    <>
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
        <p className="mt-2 truncate text-xs font-medium text-[var(--sm-text-muted)]">
          {detail}
        </p>
      ) : null}
    </>
  );

  const className =
    "sm-card flex flex-col justify-between p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]";

  if (href) {
    return (
      <Link href={href} className={className}>
        {cardBody}
      </Link>
    );
  }

  return <div className={className}>{cardBody}</div>;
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
  const newsPercent = computePercentChange(
    newsUpdates.current,
    newsUpdates.previous,
  );

  const rankedBrands = sortByCount(data.brands);
  const rankedSites = sortByCount(data.sites);
  const rankedItems = sortByCount(data.items);
  const rankedNews = sortByCount(data.news);
  const usingRecentNewsFallback =
    rankedNews.length > 0 &&
    rankedNews.every((item) => resolveEntityCount(item) === null);
  const topBrand = rankedBrands[0] ?? null;
  const topSite = rankedSites[0] ?? null;
  const topItems = rankedItems.slice(0, 3);
  const featuredEvent = data.events[0] ?? null;
  const bestSavings = findBestSavingsDeal(rankedNews);
  const headlineCpi =
    macro?.cpiSeries.find((entry) => entry.id === "CUUR0000SA0") ?? null;

  const siteOption = useMemo(
    () => buildPopularPieOption(data.sites, messages.topStore),
    [data.sites, messages.topStore],
  );
  const brandOption = useMemo(
    () => buildPopularPieOption(data.brands, messages.topBrand),
    [data.brands, messages.topBrand],
  );
  const activeTrafficList = entityTab === "brands" ? rankedBrands : rankedSites;

  let secondKpi: {
    label: string;
    value: string;
    detail: string;
    href?: string;
    icon: React.ReactNode;
  };
  if (bestSavings) {
    const formattedPrice = formatPrice(bestSavings.price, locale);
    secondKpi = {
      label: "Best Deal Savings",
      value: `-${bestSavings.savingsPct}%`,
      detail: formattedPrice
        ? `${formattedPrice} · ${bestSavings.title}`
        : bestSavings.title,
      href: `/news-detail/${encodeURIComponent(bestSavings.id)}`,
      icon: <FireOutlined aria-hidden="true" className="text-xs" />,
    };
  } else if (data.events.length > 0 && featuredEvent) {
    secondKpi = {
      label: messages.upcomingEvent,
      value: String(data.events.length),
      detail: resolveEntityTitle(featuredEvent, messages.upcomingEvent),
      href: "/event-list",
      icon: <CalendarOutlined aria-hidden="true" className="text-xs" />,
    };
  } else if (headlineCpi?.yoyPercent !== null && headlineCpi?.yoyPercent !== undefined) {
    secondKpi = {
      label: "U.S. Inflation (YoY)",
      value: `${headlineCpi.yoyPercent > 0 ? "+" : ""}${headlineCpi.yoyPercent.toFixed(2)}%`,
      detail: headlineCpi.latestLabel
        ? `BLS CPI · ${headlineCpi.latestLabel}`
        : "BLS Headline CPI",
      icon: <FireOutlined aria-hidden="true" className="text-xs" />,
    };
  } else {
    secondKpi = {
      label: "Best Deal Savings",
      value: "—",
      detail: messages.attentionBoard.noData,
      href: "/news-list",
      icon: <FireOutlined aria-hidden="true" className="text-xs" />,
    };
  }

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

              <div className="flex items-center gap-3 py-2.5">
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

              <div className="flex items-start gap-3 py-2.5 last:pb-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]">
                  <ShoppingOutlined aria-hidden="true" className="text-xs" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {messages.topItems}
                  </p>
                  {topItems.length > 0 ? (
                    <ol className="mt-1.5 space-y-1.5">
                      {topItems.map((item, index) => {
                        const id = resolveEntityId(item, `item-${index + 1}`);
                        const title = resolveEntityTitle(
                          item,
                          `${messages.topItems} ${index + 1}`,
                        );
                        const views = resolveEntityCount(item);
                        return (
                          <li
                            key={id}
                            className="flex items-center justify-between gap-2"
                          >
                            <Link
                              href={`/item-detail/${encodeURIComponent(id)}`}
                              title={title}
                              className="group flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                            >
                              <span className="sm-numeral inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] text-[10px] font-bold text-[var(--sm-link)]">
                                {index + 1}
                              </span>
                              <span className="truncate">{title}</span>
                            </Link>
                            {views !== null && views > 0 ? (
                              <span className="sm-numeral shrink-0 text-[11px] font-semibold text-[var(--sm-text-muted)]">
                                {views.toLocaleString()}
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p className="mt-0.5 truncate text-xs text-[var(--sm-text-muted)]">
                      {messages.noItemActivity}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="New Deals (30d)"
          value={newsUpdates.current.toLocaleString()}
          detail={`${newsPercent >= 0 ? messages.metrics.up : messages.metrics.down} ${formatSignedPercent(Math.abs(newsPercent))} · ${messages.metrics.last30d}`}
          href="/news-list"
          icon={<ReadOutlined aria-hidden="true" className="text-xs" />}
          accent="brand"
        />
        <MetricCard
          label={secondKpi.label}
          value={secondKpi.value}
          detail={secondKpi.detail}
          href={secondKpi.href}
          icon={secondKpi.icon}
          accent="emerald"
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
          href={topBrand ? `/brand-detail/${resolveEntityId(topBrand)}` : undefined}
          icon={<StarOutlined aria-hidden="true" className="text-xs" />}
          accent="amber"
        />
        <MetricCard
          label="Most Popular Store"
          value={
            topSite
              ? resolveEntityTitle(topSite, messages.topStore)
              : messages.metrics.noActivity
          }
          detail={
            topSite
              ? `${toNumber(topSite.count).toLocaleString()} ${messages.metrics.views}`
              : messages.metrics.noActivity
          }
          href={topSite ? `/site-detail/${resolveEntityId(topSite)}` : undefined}
          icon={<ShopOutlined aria-hidden="true" className="text-xs" />}
          accent="ocean"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(21rem,0.75fr)] xl:items-stretch">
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
          eyebrow={messages.trafficSplit.eyebrow}
          title={
            entityTab === "brands"
              ? messages.trafficSplit.brandsTitle
              : messages.trafficSplit.sitesTitle
          }
          description={messages.trafficSplit.description}
          className="h-full"
          controls={
            <div className="inline-flex flex-wrap gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
              {[
                { key: "brands", label: messages.trafficSplit.tabs.brands },
                { key: "sites", label: messages.trafficSplit.tabs.sites },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setEntityTab(option.key as "sites" | "brands")}
                  className={[
                    "cursor-pointer whitespace-nowrap rounded-[var(--sm-radius-sm)] px-3.5 py-1.5 text-xs font-semibold transition",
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
          <div className="flex flex-1 flex-col justify-between gap-4">
            <ModernChartSurface
              option={entityTab === "brands" ? brandOption : siteOption}
              height={320}
              emptyMessage={
                entityTab === "brands"
                  ? messages.trafficSplit.noBrandData
                  : messages.trafficSplit.noSiteData
              }
              onPointClick={(params) => {
                const target = extractChartPointEntity(params);
                const entityId = target ? resolveEntityId(target, "") : "";

                if (!entityId) {
                  return;
                }

                router.push(
                  entityTab === "brands"
                    ? `/brand-detail/${encodeURIComponent(entityId)}`
                    : `/site-detail/${encodeURIComponent(entityId)}`,
                );
              }}
            />

            {activeTrafficList.length > 0 ? (
              <div className="border-t border-[var(--sm-border-subtle)] pt-3.5">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  {entityTab === "brands" ? "Top Brands" : "Top Stores"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeTrafficList.slice(0, 5).map((entry, index) => {
                    const id = resolveEntityId(entry, `leader-${index}`);
                    const label = resolveEntityTitle(
                      entry,
                      entityTab === "brands"
                        ? messages.topBrand
                        : messages.topStore,
                    );
                    const href =
                      entityTab === "brands"
                        ? `/brand-detail/${encodeURIComponent(id)}`
                        : `/site-detail/${encodeURIComponent(id)}`;
                    return (
                      <Link
                        key={id}
                        href={href}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)] hover:text-[var(--sm-link)]"
                      >
                        <span className="truncate">{label}</span>
                        <span className="sm-numeral shrink-0 text-[11px] font-bold text-[var(--sm-link)]">
                          {toNumber(entry.count).toLocaleString()}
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
                    className="flex min-h-48 flex-col justify-center px-8 py-7 text-center transition hover:bg-[var(--sm-surface-tint)]"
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
