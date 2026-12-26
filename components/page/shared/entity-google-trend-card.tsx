"use client";

import { useMemo, useState } from "react";

import {
  ModernChartSurface,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import { SectionCard } from "@/components/page/shared/section-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type TrendTimelinePoint = {
  label: string;
  timestamp: number;
  value: number;
};

type TrendRangeKey = "6m" | "1y" | "2y";
type TrendChartStyle = "line" | "bar";

const RANGE_OPTIONS: Array<{ key: TrendRangeKey; label: string; months: number }> = [
  { key: "6m", label: "6M", months: 6 },
  { key: "1y", label: "1Y", months: 12 },
  { key: "2y", label: "2Y", months: 24 },
];

export function extractTrendTimelinePoints(payload: EntityRecord | null | undefined): TrendTimelinePoint[] {
  if (
    !payload ||
    !("default" in payload) ||
    typeof payload.default !== "object" ||
    !payload.default ||
    !("timelineData" in payload.default) ||
    !Array.isArray(payload.default.timelineData)
  ) {
    return [];
  }

  const rawPoints = payload.default.timelineData as EntityRecord[];
  const parsed: TrendTimelinePoint[] = [];

  for (const point of rawPoints) {
    const label =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime.trim()
        : null;
    const rawTime =
      "time" in point && (typeof point.time === "number" || typeof point.time === "string")
        ? Number(point.time)
        : Number.NaN;
    const rawValue =
      "value" in point && Array.isArray(point.value)
        ? point.value[0]
        : "formattedValue" in point && Array.isArray(point.formattedValue)
          ? point.formattedValue[0]
          : null;
    const numericValue =
      typeof rawValue === "number"
        ? rawValue
        : typeof rawValue === "string"
          ? Number(rawValue.replace(/[^\d.-]/g, ""))
          : Number.NaN;

    if (!label || !Number.isFinite(numericValue)) {
      continue;
    }

    const parsedDate = Date.parse(label);
    const timestamp = Number.isFinite(parsedDate)
      ? parsedDate
      : Number.isFinite(rawTime)
        ? rawTime * 1000
        : Number.NaN;

    if (!Number.isFinite(timestamp)) {
      continue;
    }

    parsed.push({
      label,
      timestamp,
      value: numericValue,
    });
  }

  parsed.sort((left, right) => left.timestamp - right.timestamp);

  if (!parsed.length) {
    return [];
  }

  // Keep up to the most recent 2 years relative to the latest data point.
  const latest = new Date(parsed[parsed.length - 1].timestamp);
  const cutoff = new Date(latest);
  cutoff.setFullYear(cutoff.getFullYear() - 2);
  const cutoffTime = cutoff.getTime();

  return parsed.filter((point) => point.timestamp >= cutoffTime);
}

export function filterTrendPointsByMonths(
  points: TrendTimelinePoint[],
  months: number,
): TrendTimelinePoint[] {
  if (!points.length) {
    return [];
  }

  const latest = new Date(points[points.length - 1].timestamp);
  const cutoff = new Date(latest);
  cutoff.setMonth(cutoff.getMonth() - months);
  const cutoffTime = cutoff.getTime();
  const filtered = points.filter((point) => point.timestamp >= cutoffTime);

  return filtered.length >= 2 ? filtered : points;
}

export function summarizeTrendPoints(points: TrendTimelinePoint[]) {
  if (!points.length) {
    return null;
  }

  const latest = points[points.length - 1];
  let peak = points[0];
  let sum = 0;

  for (const point of points) {
    sum += point.value;
    if (point.value > peak.value) {
      peak = point;
    }
  }

  const average = Math.round(sum / points.length);
  let momentumPercent: number | null = null;

  if (points.length >= 4) {
    const windowSize = Math.max(2, Math.floor(points.length / 4));
    const recentSlice = points.slice(-windowSize);
    const previousSlice = points.slice(-windowSize * 2, -windowSize);
    if (previousSlice.length > 0) {
      const recentAvg =
        recentSlice.reduce((acc, point) => acc + point.value, 0) / recentSlice.length;
      const previousAvg =
        previousSlice.reduce((acc, point) => acc + point.value, 0) / previousSlice.length;
      if (previousAvg > 0) {
        momentumPercent = Math.round(((recentAvg - previousAvg) / previousAvg) * 100);
      } else if (recentAvg > 0) {
        momentumPercent = 100;
      } else {
        momentumPercent = 0;
      }
    }
  }

  return {
    latest,
    peak,
    average,
    momentumPercent,
  };
}

function buildInteractiveTrendOption(
  points: TrendTimelinePoint[],
  style: TrendChartStyle,
  labels: { interestAxis: string; searchInterestSeries: string },
): ModernChartOption | null {
  if (!points.length) {
    return null;
  }

  if (style === "bar") {
    return {
      chart: "bar",
      indexBy: "label",
      keys: ["value"],
      yTitle: labels.interestAxis,
      data: points.map((point) => ({
        label: point.label,
        value: point.value,
      })),
    };
  }

  return {
    chart: "line",
    enableArea: true,
    hidePoints: points.length > 24,
    xTickCount: 5,
    yMin: 0,
    yMax: 100,
    yTitle: labels.interestAxis,
    data: [
      {
        id: labels.searchInterestSeries,
        color: "#00989b",
        data: points.map((point) => ({
          x: new Date(point.timestamp),
          y: point.value,
        })),
      },
    ],
  };
}

type EntityGoogleTrendCardProps = {
  option: ModernChartOption | null;
  trendData?: EntityRecord | null;
  entityTitle?: string;
  emptyMessage: string;
  height?: number;
};

export function EntityGoogleTrendCard({
  option,
  trendData = null,
  entityTitle,
  emptyMessage,
  height = 260,
}: EntityGoogleTrendCardProps) {
  const locale = useLocaleOrDefault();
  const trendsCopy = getEntityDetailMessages(locale).trends;
  const [range, setRange] = useState<TrendRangeKey>("2y");
  const [chartStyle, setChartStyle] = useState<TrendChartStyle>("line");

  const allPoints = useMemo(() => extractTrendTimelinePoints(trendData), [trendData]);
  const selectedRange = RANGE_OPTIONS.find((item) => item.key === range) ?? RANGE_OPTIONS[2];
  const visiblePoints = useMemo(
    () => filterTrendPointsByMonths(allPoints, selectedRange.months),
    [allPoints, selectedRange.months],
  );
  const summary = useMemo(() => summarizeTrendPoints(visiblePoints), [visiblePoints]);
  const activeOption = useMemo(() => {
    if (visiblePoints.length > 0) {
      return buildInteractiveTrendOption(visiblePoints, chartStyle, {
        interestAxis: trendsCopy.interestAxis,
        searchInterestSeries: trendsCopy.searchInterestSeries,
      });
    }
    return option;
  }, [
    visiblePoints,
    chartStyle,
    option,
    trendsCopy.interestAxis,
    trendsCopy.searchInterestSeries,
  ]);

  const momentumBadge =
    summary?.momentumPercent !== null && summary?.momentumPercent !== undefined
      ? summary.momentumPercent >= 8
        ? {
            label: formatMessage(trendsCopy.rising, {
              percent: summary.momentumPercent,
            }),
            className:
              "bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)] border-[var(--sm-border-strong)]",
          }
        : summary.momentumPercent <= -8
          ? {
              label: formatMessage(trendsCopy.cooling, {
                percent: summary.momentumPercent,
              }),
              className:
                "bg-[var(--sm-surface)] text-[var(--sm-accent-coral)] border-[var(--sm-accent-coral)]/30",
            }
          : {
              label: trendsCopy.steady,
              className:
                "bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] border-[var(--sm-border)]",
            }
      : null;

  return (
    <SectionCard className="flex h-full flex-col bg-[var(--sm-surface)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
              {trendsCopy.eyebrow}
            </p>
            {momentumBadge ? (
              <span
                className={`inline-flex items-center rounded-[var(--sm-radius-pill)] border px-2 py-0.5 text-[11px] font-semibold ${momentumBadge.className}`}
              >
                {momentumBadge.label}
              </span>
            ) : null}
          </div>
          <h3 className="mt-1 text-base font-semibold text-[var(--sm-text)]">
            {trendsCopy.title}
          </h3>
        </div>

        {allPoints.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label={trendsCopy.timeframeAria}
              className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
            >
              {RANGE_OPTIONS.map((item) => {
                const active = range === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRange(item.key)}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-1 text-xs font-semibold transition",
                      active
                        ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                        : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label={trendsCopy.chartStyleAria}
              className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
            >
              {(["line", "bar"] as const).map((styleKey) => {
                const active = chartStyle === styleKey;
                return (
                  <button
                    key={styleKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setChartStyle(styleKey)}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-1 text-xs font-semibold transition",
                      active
                        ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                        : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {styleKey === "line" ? trendsCopy.area : trendsCopy.bars}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {summary ? (
        <dl className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
              {trendsCopy.latest}
            </dt>
            <dd className="sm-numeral mt-0.5 text-base font-bold text-[var(--sm-text)]">
              {summary.latest.value}
              <span className="text-xs font-normal text-[var(--sm-text-muted)]"> / 100</span>
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
              {trendsCopy.peak}
            </dt>
            <dd className="sm-numeral mt-0.5 truncate text-base font-bold text-[var(--sm-text)]" title={summary.peak.label}>
              {summary.peak.value}
              <span className="ml-1 text-[11px] font-medium text-[var(--sm-text-muted)]">
                {summary.peak.label}
              </span>
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
              {trendsCopy.average}
            </dt>
            <dd className="sm-numeral mt-0.5 text-base font-bold text-[var(--sm-text)]">
              {summary.average}
              <span className="text-xs font-normal text-[var(--sm-text-muted)]"> / 100</span>
            </dd>
          </div>
        </dl>
      ) : null}

      <div
        className="mt-4 flex-1"
        aria-label={
          entityTitle
            ? formatMessage(trendsCopy.chartAria, { title: entityTitle })
            : undefined
        }
      >
        <ModernChartSurface option={activeOption} height={height} emptyMessage={emptyMessage} />
      </div>
    </SectionCard>
  );
}
