"use client";

import React from "react";
import {
  EnvironmentOutlined,
  TagOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import { AnalyticsChartCard } from "@/components/page/shared/analytics-primitives";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  buildEventTypeBreakdown,
  buildMonthlyEventActivity,
  EVENT_TYPE_META,
  findNextEvents,
  formatEventCountdown,
  formatEventScheduleRange,
  readEventMetadata,
  readEventRelatedDeals,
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
  section?: "all" | "upcoming" | "yearly";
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

  const nextEvents = React.useMemo(
    () => findNextEvents([...monthEvents, ...yearEvents], referenceTime, 3),
    [monthEvents, yearEvents, referenceTime],
  );

  const annualSource = yearEvents.length ? yearEvents : monthEvents;

  const annualActivity = React.useMemo(
    () => buildMonthlyEventActivity(annualSource, year, locale),
    [annualSource, year, locale],
  );

  const typeBreakdown = React.useMemo(
    () => buildEventTypeBreakdown(annualSource, locale),
    [annualSource, locale],
  );

  const showUpcoming = section === "all" || section === "upcoming";
  const showYearly = section === "all" || section === "yearly";

  if (section === "upcoming" && nextEvents.length === 0) {
    return null;
  }

  return (
    <div className="space-y-5">
      {showUpcoming && nextEvents.length > 0 ? (
        <section aria-label={insightsCopy.upNextGridAria} className="space-y-3">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {nextEvents.map(({ event, status }, index) => {
              const id = resolveEntityId(event, `next-event-${index + 1}`);
              const meta = readEventMetadata(event);
              const typeMeta = EVENT_TYPE_META[meta.eventType];
              const deals = readEventRelatedDeals(event);
              const scheduleRange = formatEventScheduleRange(event, locale);
              const summary = stripMarkdownToPlainText(
                resolveEntityDescription(event),
              );
              const title = resolveEntityTitle(
                event,
                insightsCopy.featuredEventFallback,
              );

              return (
                <article
                  key={id}
                  className="sm-card group relative flex flex-col justify-between gap-3 overflow-hidden border-[var(--sm-border)] p-4 transition hover:-translate-y-0.5 hover:border-[var(--sm-brand-500)] hover:shadow-sm"
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                      status === "live"
                        ? "from-[var(--sm-accent-emerald)] via-[var(--sm-brand-300)] to-transparent"
                        : "from-[var(--sm-brand-500)] via-[var(--sm-brand-300)] to-transparent"
                    }`}
                  />

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={[
                            "inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                            status === "live"
                              ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]"
                              : "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-200",
                          ].join(" ")}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${status === "live" ? "bg-[var(--sm-accent-emerald)]" : "bg-sky-500"}`}
                          />
                          {status === "live"
                            ? eventsCopy.statusLive
                            : insightsCopy.upNext}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
                        >
                          {eventsCopy.types[meta.eventType]}
                        </span>
                      </div>
                      <span className="sm-numeral text-xs font-semibold text-[var(--sm-link)]">
                        {formatEventCountdown(event, referenceTime, locale)}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-base leading-snug font-bold tracking-tight text-[var(--sm-text)]">
                      <button
                        type="button"
                        onClick={() => onInspectEvent(event)}
                        className="cursor-pointer text-left transition after:absolute after:inset-0 hover:text-[var(--sm-link)]"
                      >
                        {title}
                      </button>
                    </h3>

                    {summary ? (
                      <p className="line-clamp-2 text-xs leading-5 text-[var(--sm-text-secondary)]">
                        {summary}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--sm-border-subtle)] pt-2.5 text-xs text-[var(--sm-text-secondary)]">
                    {scheduleRange ? (
                      <span className="sm-numeral font-medium">
                        {scheduleRange}
                      </span>
                    ) : null}
                    {meta.organizer ? (
                      <span className="inline-flex items-center gap-1 truncate">
                        <TeamOutlined aria-hidden="true" />
                        {meta.organizer}
                      </span>
                    ) : null}
                    {meta.location ? (
                      <span className="inline-flex items-center gap-1 truncate">
                        <EnvironmentOutlined aria-hidden="true" />
                        {meta.location}
                      </span>
                    ) : null}
                    {deals.length > 0 ? (
                      <span className="sm-numeral inline-flex items-center gap-1 font-semibold text-[var(--sm-link)]">
                        <TagOutlined aria-hidden="true" />
                        {formatMessage(
                          deals.length === 1
                            ? insightsCopy.linkedDealSingular
                            : insightsCopy.linkedDealPlural,
                          { count: deals.length },
                        )}
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {showYearly ? (
        <section
          aria-label={formatMessage(insightsCopy.yearlyOverviewTitle, { year })}
          className="sm-card space-y-5 p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {insightsCopy.yearlyOverviewEyebrow}
              </span>
              <h2 className="text-xl leading-tight font-bold tracking-tight text-[var(--sm-text)] sm:text-2xl">
                {formatMessage(insightsCopy.yearlyOverviewTitle, { year })}
              </h2>
              <p className="text-sm text-[var(--sm-text-secondary)]">
                {formatMessage(insightsCopy.yearlyOverviewSubtitle, { year })}
              </p>
            </div>
            {annualSource.length > 0 ? (
              <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--sm-text-secondary)]">
                {formatMessage(insightsCopy.scheduledInYear, {
                  count: annualSource.length.toLocaleString(),
                  year,
                })}
              </span>
            ) : null}
          </div>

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
                        <span className="sm-numeral text-[11px] opacity-80">
                          {entry.count}
                        </span>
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
                          onClick={() =>
                            onSelectType(active ? "all" : entry.type)
                          }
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
                          <span className="sm-numeral opacity-75">
                            ({entry.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </AnalyticsChartCard>
          </div>
        </section>
      ) : null}
    </div>
  );
}
