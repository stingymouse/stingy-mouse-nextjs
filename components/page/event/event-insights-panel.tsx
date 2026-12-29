"use client";

import React from "react";
import {
  ArrowRightOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  TagOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
} from "@/components/page/shared/analytics-primitives";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  resolveEntityDescription,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  buildEventTypeBreakdown,
  buildMonthlyEventActivity,
  EVENT_TYPE_META,
  findSpotlightEvent,
  formatEventCountdown,
  formatEventScheduleRange,
  readEventMetadata,
  readEventRelatedDeals,
  resolveEventStatus,
  stripMarkdownToPlainText,
  type EventCategoryType,
} from "./event-list-page.helpers";

type EventInsightsPanelProps = {
  monthEvents: EntityRecord[];
  yearEvents: EntityRecord[];
  monthDate: Date;
  locale: SupportedLocale;
  referenceTime: number;
  selectedType: EventCategoryType | "all";
  onSelectType: (nextType: EventCategoryType | "all") => void;
  onInspectEvent: (event: EntityRecord) => void;
  section?: "all" | "kpis" | "details";
};

export function EventInsightsPanel({
  monthEvents,
  yearEvents,
  monthDate,
  locale,
  referenceTime,
  selectedType,
  onSelectType,
  onInspectEvent,
  section = "all",
}: EventInsightsPanelProps) {
  const eventsCopy = getAppMessages(locale).eventsPage;
  const insightsCopy = eventsCopy.insights;
  const year = monthDate.getFullYear();
  const activeMonthIndex = monthDate.getMonth();

  const metrics = React.useMemo(() => {
    let liveCount = 0;
    let upcomingCount = 0;
    let totalDeals = 0;
    let dealEventsCount = 0;

    for (const event of monthEvents) {
      const status = resolveEventStatus(event, referenceTime);
      if (status === "live") liveCount += 1;
      if (status === "upcoming") upcomingCount += 1;

      const deals = readEventRelatedDeals(event);
      if (deals.length > 0) {
        totalDeals += deals.length;
        dealEventsCount += 1;
      }
    }

    return { liveCount, upcomingCount, totalDeals, dealEventsCount };
  }, [monthEvents, referenceTime]);

  const spotlight = React.useMemo(
    () =>
      findSpotlightEvent(monthEvents, referenceTime) ??
      findSpotlightEvent(yearEvents, referenceTime),
    [monthEvents, yearEvents, referenceTime],
  );

  const annualActivity = React.useMemo(
    () => buildMonthlyEventActivity(yearEvents.length ? yearEvents : monthEvents, year, locale),
    [yearEvents, monthEvents, year, locale],
  );

  const typeBreakdown = React.useMemo(
    () => buildEventTypeBreakdown(yearEvents.length ? yearEvents : monthEvents, locale),
    [yearEvents, monthEvents, locale],
  );

  const spotlightMeta = spotlight ? readEventMetadata(spotlight.event) : null;
  const spotlightTypeMeta = spotlightMeta ? EVENT_TYPE_META[spotlightMeta.eventType] : null;
  const spotlightDeals = spotlight ? readEventRelatedDeals(spotlight.event) : [];
  const spotlightSummary = spotlight
    ? stripMarkdownToPlainText(resolveEntityDescription(spotlight.event))
    : "";

  const showKpis = section === "all" || section === "kpis";
  const showDetails = section === "all" || section === "details";

  return (
    <div className="space-y-5">
      {showKpis ? (
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <AnalyticsKpiCard
            label={insightsCopy.eventsThisMonth}
            value={monthEvents.length.toLocaleString()}
            detail={
              yearEvents.length > 0
                ? formatMessage(insightsCopy.scheduledInYear, {
                    count: yearEvents.length.toLocaleString(),
                    year,
                  })
                : formatMessage(insightsCopy.inMonth, {
                    month: monthDate.toLocaleString(locale, {
                      month: "long",
                      year: "numeric",
                    }),
                  })
            }
            accent="brand"
          />
          <AnalyticsKpiCard
            label={insightsCopy.happeningNow}
            value={metrics.liveCount.toLocaleString()}
            detail={
              metrics.liveCount > 0
                ? insightsCopy.activeShoppingWindows
                : insightsCopy.noLiveEvents
            }
            accent="emerald"
          />
          <AnalyticsKpiCard
            label={insightsCopy.upcoming}
            value={metrics.upcomingCount.toLocaleString()}
            detail={
              spotlight && spotlight.status === "upcoming"
                ? formatEventCountdown(spotlight.event, referenceTime, locale)
                : metrics.upcomingCount > 0
                  ? insightsCopy.scheduledLaterThisMonth
                  : insightsCopy.noUpcomingEvents
            }
            accent="ocean"
          />
          <AnalyticsKpiCard
            label={insightsCopy.linkedDeals}
            value={metrics.totalDeals.toLocaleString()}
            detail={
              metrics.dealEventsCount > 0
                ? formatMessage(
                    metrics.dealEventsCount === 1
                      ? insightsCopy.acrossOneEvent
                      : insightsCopy.acrossManyEvents,
                    { count: metrics.dealEventsCount },
                  )
                : insightsCopy.noDealsLinkedThisMonth
            }
            accent="amber"
          />
        </div>
      ) : null}

      {showDetails && spotlight && spotlightMeta && spotlightTypeMeta ? (
        <article
          aria-label={insightsCopy.spotlightAria}
          className="sm-card relative overflow-hidden border-[var(--sm-border-strong)] p-4 sm:p-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--sm-brand-500)] via-[var(--sm-brand-300)] to-transparent"
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={[
                    "inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]",
                    spotlight.status === "live"
                      ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]"
                      : "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${spotlight.status === "live" ? "bg-[var(--sm-accent-emerald)]" : "bg-sky-500"}`}
                  />
                  {spotlight.status === "live"
                    ? insightsCopy.liveSpotlight
                    : insightsCopy.upNext}
                </span>
                <span
                  className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-xs font-semibold ${spotlightTypeMeta.badgeClass}`}
                >
                  {eventsCopy.types[spotlightMeta.eventType]}
                </span>
                <span className="sm-numeral text-xs font-semibold text-[var(--sm-link)]">
                  {formatEventCountdown(spotlight.event, referenceTime, locale)}
                </span>
              </div>

              <h2 className="text-lg font-bold tracking-tight wrap-anywhere text-[var(--sm-text)] sm:text-xl">
                {resolveEntityTitle(
                  spotlight.event,
                  insightsCopy.featuredEventFallback,
                )}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--sm-text-secondary)]">
                {formatEventScheduleRange(spotlight.event, locale) ? (
                  <span className="sm-numeral font-medium">
                    {formatEventScheduleRange(spotlight.event, locale)}
                  </span>
                ) : null}
                {spotlightMeta.organizer ? (
                  <span className="inline-flex items-center gap-1">
                    <TeamOutlined aria-hidden="true" />
                    {spotlightMeta.organizer}
                  </span>
                ) : null}
                {spotlightMeta.location ? (
                  <span className="inline-flex items-center gap-1">
                    <EnvironmentOutlined aria-hidden="true" />
                    {spotlightMeta.location}
                  </span>
                ) : null}
                {spotlightDeals.length > 0 ? (
                  <span className="sm-numeral inline-flex items-center gap-1 font-semibold text-[var(--sm-link)]">
                    <TagOutlined aria-hidden="true" />
                    {formatMessage(
                      spotlightDeals.length === 1
                        ? insightsCopy.linkedDealSingular
                        : insightsCopy.linkedDealPlural,
                      { count: spotlightDeals.length },
                    )}
                  </span>
                ) : null}
              </div>

              {spotlightSummary ? (
                <p className="line-clamp-2 max-w-3xl text-sm leading-6 text-[var(--sm-text-secondary)]">
                  {spotlightSummary}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="primary"
                icon={<ArrowRightOutlined aria-hidden="true" />}
                iconPlacement="end"
                onClick={() => onInspectEvent(spotlight.event)}
              >
                {insightsCopy.inspectEvent}
              </Button>
              {spotlightMeta.website ? (
                <AppButtonLink
                  href={spotlightMeta.website}
                  target="_blank"
                  icon={<ExportOutlined aria-hidden="true" />}
                >
                  {insightsCopy.website}
                </AppButtonLink>
              ) : null}
            </div>
          </div>
        </article>
      ) : null}

      {showDetails ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <AnalyticsChartCard
          eyebrow={formatMessage(insightsCopy.eventCadenceEyebrow, { year })}
          title={insightsCopy.monthlyActivityTitle}
          description={insightsCopy.monthlyActivityDescription}
          className="h-full"
        >
          <div className="space-y-4">
            <div className="overflow-hidden">
              <ModernChartSurface
                option={annualActivity.chartOption}
                height={240}
                emptyMessage={formatMessage(insightsCopy.emptyYearEvents, {
                  year,
                })}
              />
            </div>

            <nav
              aria-label={formatMessage(insightsCopy.monthQuickNavAria, {
                year,
              })}
              className="grid grid-cols-4 gap-1.5 sm:grid-cols-6"
            >
              {annualActivity.months.map((entry) => {
                const isActive = entry.monthIndex === activeMonthIndex;
                return (
                  <Link
                    key={entry.href}
                    href={entry.href}
                    prefetch={false}
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      "flex items-center justify-between gap-1 rounded-[var(--sm-radius-md)] border px-2.5 py-1.5 text-xs font-semibold transition",
                      isActive
                        ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                        : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-brand-300)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    <span>{entry.shortLabel}</span>
                    <span className="sm-numeral text-[11px] opacity-80">{entry.count}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={formatMessage(insightsCopy.categoryMixEyebrow, { year })}
          title={insightsCopy.eventTypesTitle}
          description={insightsCopy.eventTypesDescription}
          className="h-full"
        >
          <div className="flex flex-1 flex-col justify-between gap-4">
            <div className="overflow-hidden">
              <ModernChartSurface
                option={typeBreakdown.chartOption}
                height={240}
                emptyMessage={insightsCopy.emptyEventTypes}
              />
            </div>

            {typeBreakdown.counts.length > 0 ? (
              <div
                role="group"
                aria-label={insightsCopy.filterCategoryAria}
                className="flex flex-wrap gap-1.5"
              >
                <button
                  type="button"
                  aria-pressed={selectedType === "all"}
                  onClick={() => onSelectType("all")}
                  className={[
                    "cursor-pointer rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold transition",
                    selectedType === "all"
                      ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                      : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                  ].join(" ")}
                >
                  {insightsCopy.allTypes}
                </button>
                {typeBreakdown.counts.map((entry) => {
                  const active = selectedType === entry.type;
                  return (
                    <button
                      key={entry.type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectType(active ? "all" : entry.type)}
                      className={[
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold transition",
                        active
                          ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                          : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>{entry.label}</span>
                      <span className="sm-numeral opacity-75">({entry.count})</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </AnalyticsChartCard>
      </div>
      ) : null}
    </div>
  );
}
