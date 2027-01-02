"use client";

import { Switch } from "antd";
import { useMemo, useState } from "react";

import {
  ModernChartSurface,
  type ModernChartLineSeries,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsSectionHeader,
} from "@/components/page/shared/analytics-primitives";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import {
  type BlsSeriesSummary,
  type FxCurrencyCode,
  type FxCurrencySummary,
  type HomeMacroSnapshot,
  computeYoYSeries,
} from "@/lib/macro-data";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import { CHART_COLOR_SEQUENCE, STINGYMOUSE_PALETTE } from "@/lib/theme-tokens";

type MacroCopy = {
  eyebrow: string;
  title: string;
  description: string;
  percent: string;
  value: string;
  blsSource: string;
  noData: string;
  seriesFallback: string;
};

type HomeMacroDashboardProps = {
  macro?: HomeMacroSnapshot | null;
  backendInflationSeries: EntityRecord[];
  macroCopy: MacroCopy;
};

type BlsViewTab = "cpi" | "categories" | "labor";
type CpiPreset = "core" | "shopping" | "autoHealth";
type LaborTab = "wages" | "unemployment";
type FxFilter = "all" | FxCurrencyCode;

const LINE_PALETTE = CHART_COLOR_SEQUENCE;

function formatDeltaPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

function formatCompactPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function formatStaplePrice(value: number | null, unit?: string): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }
  const decimals = unit === "/ kWh" ? 3 : 2;
  return `$${value.toFixed(decimals)}`;
}

function formatFxRate(rate: number, code: FxCurrencyCode): string {
  return code === "JPY" ? rate.toFixed(2) : rate.toFixed(3);
}

export function computeTightYBounds(
  series: ModernChartLineSeries[],
  padRatio = 0.18,
): { yMin?: number; yMax?: number } {
  let minVal = Number.POSITIVE_INFINITY;
  let maxVal = Number.NEGATIVE_INFINITY;

  for (const entry of series) {
    for (const pt of entry.data) {
      if (Number.isFinite(pt.y)) {
        if (pt.y < minVal) minVal = pt.y;
        if (pt.y > maxVal) maxVal = pt.y;
      }
    }
  }

  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    return {};
  }

  const span = maxVal - minVal;
  const pad =
    span > 0
      ? span * padRatio
      : Math.max(Math.abs(maxVal) * 0.05, 0.5);

  return {
    yMin: Number((minVal - pad).toFixed(4)),
    yMax: Number((maxVal + pad).toFixed(4)),
  };
}

export function buildSeriesMinMaxMarkers(
  series: ModernChartLineSeries[],
  formatValue: (value: number) => string,
): Array<Record<string, unknown>> {
  const markers: Array<Record<string, unknown>> = [];

  for (const entry of series) {
    if (entry.data.length < 2) {
      continue;
    }

    let maxPt = entry.data[0];
    let minPt = entry.data[0];
    for (const pt of entry.data) {
      if (pt.y > maxPt.y) maxPt = pt;
      if (pt.y < minPt.y) minPt = pt;
    }

    const fill = entry.color ?? STINGYMOUSE_PALETTE.brand500;
    markers.push({
      id: `${entry.id}-high`,
      type: "point",
      x: maxPt.x,
      y: maxPt.y,
      symbol: "circle",
      size: 8,
      fill,
      stroke: "#ffffff",
      strokeWidth: 2,
      label: formatValue(maxPt.y),
      labelPadding: 6,
    });

    if (minPt.x !== maxPt.x || minPt.y !== maxPt.y) {
      markers.push({
        id: `${entry.id}-low`,
        type: "point",
        x: minPt.x,
        y: minPt.y,
        symbol: "circle",
        size: 8,
        fill,
        stroke: "#ffffff",
        strokeWidth: 2,
        label: formatValue(minPt.y),
        labelOffsetY: 22,
      });
    }
  }

  return markers;
}

export function buildBackendInflationOption(
  series: EntityRecord[],
  percentMode: boolean,
  fallbackName: string,
): ModernChartOption | null {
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
            "value" in row && typeof row.value === "string"
              ? Number(row.value)
              : null;
          const date = new Date(`${row.periodName} 1, ${row.year}`);
          if (value === null || Number.isNaN(date.getTime())) {
            return null;
          }

          return { date: date.toISOString(), value };
        })
        .filter((row): row is { date: string; value: number } => Boolean(row));

      const values = percentMode
        ? parsed
            .map((row, index, allRows) => {
              if (index < 12 || allRows[index - 12].value === 0) {
                return null;
              }
              const previous = allRows[index - 12];
              const percent =
                ((row.value - previous.value) / previous.value) * 100;
              return [row.date, Number(percent.toFixed(2))] as [string, number];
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
        values,
      };
    })
    .filter((line): line is { name: string; values: Array<[string, number]> } =>
      Boolean(line),
    );

  if (!lines.length) {
    return null;
  }

  const chartSeries: ModernChartLineSeries[] = lines.map((line, index) => ({
    id: line.name,
    color: LINE_PALETTE[index % LINE_PALETTE.length],
    data: line.values.map(([date, value]) => ({ x: date, y: value })),
  }));

  return {
    chart: "line",
    hidePoints: true,
    data: chartSeries,
    markers: buildSeriesMinMaxMarkers(chartSeries, (val) =>
      percentMode ? formatCompactPercent(val) : val.toFixed(1),
    ),
    ...computeTightYBounds(chartSeries, 0.2),
    ...(percentMode ? { yTitle: "%" } : {}),
  };
}

type MacroDashboardCopy = ReturnType<typeof getAppMessages>["home"]["macroDashboard"];

function resolveSeriesLabel(
  seriesId: string,
  fallback: string,
  dashboardCopy: MacroDashboardCopy,
): string {
  const labels = dashboardCopy.seriesLabels as Record<string, string> | undefined;
  return labels?.[seriesId] ?? fallback;
}

function buildBlsCpiLineOption(
  seriesList: BlsSeriesSummary[],
  preset: CpiPreset,
  percentMode: boolean,
  dashboardCopy: MacroDashboardCopy,
): ModernChartOption | null {
  const filtered = seriesList.filter((entry) => entry.group === preset);
  const active = filtered.length > 0 ? filtered : seriesList.slice(0, 4);

  const lines: ModernChartLineSeries[] = [];
  for (let index = 0; index < active.length; index += 1) {
    const entry = active[index];
    const points = percentMode ? computeYoYSeries(entry.points) : entry.points;
    if (!points.length) {
      continue;
    }
    lines.push({
      id: resolveSeriesLabel(entry.id, entry.shortLabel, dashboardCopy),
      color: LINE_PALETTE[index % LINE_PALETTE.length],
      data: points.map((pt) => ({ x: pt.date, y: pt.value })),
    });
  }

  if (!lines.length) {
    return null;
  }

  return {
    chart: "line",
    hidePoints: true,
    data: lines,
    markers: buildSeriesMinMaxMarkers(lines, (val) =>
      percentMode ? formatCompactPercent(val) : val.toFixed(1),
    ),
    ...computeTightYBounds(lines, 0.22),
    yTitle: percentMode
      ? dashboardCopy.yoyPercentAxis
      : dashboardCopy.cpiIndexAxis,
  };
}

function buildCategoryYoYBarOption(
  cpiSeries: BlsSeriesSummary[],
  dashboardCopy: MacroDashboardCopy,
): ModernChartOption | null {
  const rows = cpiSeries
    .filter((entry) => entry.yoyPercent !== null)
    .sort((left, right) => (right.yoyPercent ?? 0) - (left.yoyPercent ?? 0))
    .map((entry) => ({
      category: resolveSeriesLabel(entry.id, entry.shortLabel, dashboardCopy),
      yoy: entry.yoyPercent ?? 0,
    }));

  if (!rows.length) {
    return null;
  }

  return {
    chart: "bar",
    layout: "horizontal",
    indexBy: "category",
    keys: ["yoy"],
    xTitle: dashboardCopy.yoyPercentAxis,
    data: rows,
  };
}

function buildLaborChartOption(
  laborTab: LaborTab,
  headlineCpi: BlsSeriesSummary | null,
  wageSeries: BlsSeriesSummary | null,
  unemploymentSeries: BlsSeriesSummary | null,
  dashboardCopy: MacroDashboardCopy,
): ModernChartOption | null {
  if (laborTab === "unemployment") {
    if (!unemploymentSeries?.points.length) {
      return null;
    }

    const series: ModernChartLineSeries[] = [
      {
        id: dashboardCopy.unemploymentSeries,
        color: STINGYMOUSE_PALETTE.brand500,
        data: unemploymentSeries.points.map((pt) => ({
          x: pt.date,
          y: pt.value,
        })),
      },
    ];

    return {
      chart: "line",
      enableArea: true,
      hidePoints: true,
      yTitle: dashboardCopy.ratePercentAxis,
      data: series,
      markers: buildSeriesMinMaxMarkers(series, (val) => `${val.toFixed(1)}%`),
      ...computeTightYBounds(series, 0.25),
    };
  }

  const series: ModernChartLineSeries[] = [];
  if (wageSeries?.points.length) {
    const wageYoY = computeYoYSeries(wageSeries.points);
    if (wageYoY.length) {
      series.push({
        id: dashboardCopy.hourlyWageSeries,
        color: STINGYMOUSE_PALETTE.brand500,
        data: wageYoY.map((pt) => ({ x: pt.date, y: pt.value })),
      });
    }
  }
  if (headlineCpi?.points.length) {
    const cpiYoY = computeYoYSeries(headlineCpi.points);
    if (cpiYoY.length) {
      series.push({
        id: dashboardCopy.headlineCpiSeries,
        color: STINGYMOUSE_PALETTE.accentAmber,
        data: cpiYoY.map((pt) => ({ x: pt.date, y: pt.value })),
      });
    }
  }

  if (!series.length) {
    return null;
  }

  return {
    chart: "line",
    hidePoints: true,
    yTitle: dashboardCopy.yoyPercentAxis,
    data: series,
    markers: buildSeriesMinMaxMarkers(series, formatCompactPercent),
    ...computeTightYBounds(series, 0.22),
  };
}

function buildFxOption(
  currencies: FxCurrencySummary[],
  filter: FxFilter,
  dashboardCopy: MacroDashboardCopy,
): ModernChartOption | null {
  if (!currencies.length) {
    return null;
  }

  if (filter !== "all") {
    const selected = currencies.find((item) => item.code === filter);
    if (!selected?.points.length) {
      return null;
    }

    const series: ModernChartLineSeries[] = [
      {
        id: formatMessage(dashboardCopy.fxSeriesName, { code: selected.code }),
        color: STINGYMOUSE_PALETTE.brand500,
        data: selected.points.map((pt) => ({ x: pt.date, y: pt.rate })),
      },
    ];

    return {
      chart: "line",
      enableArea: true,
      hidePoints: true,
      yTitle: `USD / ${selected.code}`,
      data: series,
      // Tight min-to-max scale so real currency swings are clearly visible (not squashed to 0)
      ...computeTightYBounds(series, 0.2),
      markers: buildSeriesMinMaxMarkers(
        series,
        (val) => `${selected.symbol}${formatFxRate(val, selected.code)}`,
      ),
    };
  }

  // Horizontal bar chart comparing 90-day USD % change across currencies
  const rows = currencies
    .filter((entry) => entry.change90dPercent !== null)
    .sort(
      (left, right) =>
        (right.change90dPercent ?? 0) - (left.change90dPercent ?? 0),
    )
    .map((entry) => ({
      currency: `USD/${entry.code}`,
      change: entry.change90dPercent ?? 0,
    }));

  if (!rows.length) {
    return null;
  }

  return {
    chart: "bar",
    layout: "horizontal",
    indexBy: "currency",
    keys: ["change"],
    xTitle: dashboardCopy.fxChangeAxis,
    data: rows,
  };
}

function buildStapleTrendOption(
  staple: BlsSeriesSummary | null,
  dashboardCopy: MacroDashboardCopy,
): ModernChartOption | null {
  if (!staple?.points.length) {
    return null;
  }

  const series: ModernChartLineSeries[] = [
    {
      id: resolveSeriesLabel(staple.id, staple.label, dashboardCopy),
      color: STINGYMOUSE_PALETTE.brand500,
      data: staple.points.map((pt) => ({ x: pt.date, y: pt.value })),
    },
  ];

  return {
    chart: "line",
    enableArea: true,
    hidePoints: true,
    data: series,
    formatYTick: (val) => formatStaplePrice(val, staple.unit),
    ...computeTightYBounds(series, 0.22),
    markers: buildSeriesMinMaxMarkers(series, (val) =>
      formatStaplePrice(val, staple.unit),
    ),
  };
}

function getBlsTabDescription(
  blsView: BlsViewTab,
  laborTab: LaborTab,
  fallbackDescription: string,
  dashboardCopy: MacroDashboardCopy,
): string {
  if (blsView === "categories") {
    return dashboardCopy.descCategories;
  }
  if (blsView === "labor") {
    return laborTab === "wages"
      ? dashboardCopy.descWages
      : dashboardCopy.descUnemployment;
  }
  return fallbackDescription;
}

function getCpiToneClass(yoyPercent: number | null | undefined): string {
  if (yoyPercent === null || yoyPercent === undefined) {
    return "text-[var(--sm-text)]";
  }
  if (yoyPercent > 3) {
    return "text-[var(--sm-accent-coral)]";
  }
  if (yoyPercent > 2) {
    return "text-[var(--sm-accent-amber)]";
  }
  return "text-[var(--sm-accent-emerald)]";
}

function BlsHeadlineStrip({
  headlineCpi,
  realWageGap,
  wageSeries,
  unemploymentSeries,
  dashboardCopy,
}: {
  headlineCpi: BlsSeriesSummary | null;
  realWageGap: number | null;
  wageSeries: BlsSeriesSummary | null;
  unemploymentSeries: BlsSeriesSummary | null;
  dashboardCopy: MacroDashboardCopy;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
          {dashboardCopy.headlineCpi}
        </p>
        <p
          className={[
            "sm-numeral mt-0.5 text-sm font-bold sm:text-base",
            getCpiToneClass(headlineCpi?.yoyPercent),
          ].join(" ")}
        >
          {formatDeltaPercent(headlineCpi?.yoyPercent ?? null)}
        </p>
      </div>
      <div className="min-w-0 border-l border-[var(--sm-border-subtle)] pl-3">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
          {dashboardCopy.realWageGap}
        </p>
        <p
          className={[
            "sm-numeral mt-0.5 text-sm font-bold sm:text-base",
            realWageGap !== null && realWageGap >= 0
              ? "text-[var(--sm-accent-emerald)]"
              : "text-[var(--sm-accent-coral)]",
          ].join(" ")}
        >
          {formatDeltaPercent(realWageGap)}
          {wageSeries?.latestValue ? (
            <span className="ml-1.5 hidden text-[11px] font-medium text-[var(--sm-text-muted)] sm:inline">
              (${wageSeries.latestValue.toFixed(2)}
              {dashboardCopy.perHour})
            </span>
          ) : null}
        </p>
      </div>
      <div className="min-w-0 border-l border-[var(--sm-border-subtle)] pl-3">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
          {dashboardCopy.unemployment}
        </p>
        <p className="sm-numeral mt-0.5 text-sm font-bold text-[var(--sm-accent-ocean)] sm:text-base">
          {unemploymentSeries?.latestValue !== null &&
          unemploymentSeries?.latestValue !== undefined
            ? `${unemploymentSeries.latestValue.toFixed(1)}%`
            : "—"}
        </p>
      </div>
    </div>
  );
}

export function HomeMacroDashboard({
  macro,
  backendInflationSeries,
  macroCopy,
}: HomeMacroDashboardProps) {
  const locale = useLocaleOrDefault();
  const dashboardCopy = getAppMessages(locale).home.macroDashboard;
  const [blsView, setBlsView] = useState<BlsViewTab>("cpi");
  const [percentMode, setPercentMode] = useState(true);
  const [cpiPreset, setCpiPreset] = useState<CpiPreset>("core");
  const [laborTab, setLaborTab] = useState<LaborTab>("wages");
  const [fxFilter, setFxFilter] = useState<FxFilter>("all");
  const [selectedStapleId, setSelectedStapleId] =
    useState<string>("APU0000708111");

  const cpiSeries = useMemo(() => macro?.cpiSeries ?? [], [macro?.cpiSeries]);
  const stapleSeries = useMemo(
    () => macro?.stapleSeries ?? [],
    [macro?.stapleSeries],
  );
  const fxCurrencies = useMemo(
    () => macro?.fxCurrencies ?? [],
    [macro?.fxCurrencies],
  );
  const headlineCpi = useMemo(
    () => cpiSeries.find((entry) => entry.id === "CUUR0000SA0") ?? null,
    [cpiSeries],
  );
  const wageSeries = macro?.wageSeries ?? null;
  const unemploymentSeries = macro?.unemploymentSeries ?? null;

  const hasLiveBls = cpiSeries.length > 0;
  const hasLaborData = Boolean(wageSeries || unemploymentSeries);
  const hasStaples = stapleSeries.length > 0;
  const hasFx = fxCurrencies.length > 0;

  const cpiOption = useMemo(
    () =>
      hasLiveBls
        ? buildBlsCpiLineOption(cpiSeries, cpiPreset, percentMode, dashboardCopy)
        : buildBackendInflationOption(
            backendInflationSeries,
            percentMode,
            macroCopy.seriesFallback,
          ),
    [
      backendInflationSeries,
      cpiPreset,
      cpiSeries,
      dashboardCopy,
      hasLiveBls,
      macroCopy.seriesFallback,
      percentMode,
    ],
  );
  const categoryBarOption = useMemo(
    () => buildCategoryYoYBarOption(cpiSeries, dashboardCopy),
    [cpiSeries, dashboardCopy],
  );
  const laborOption = useMemo(
    () =>
      buildLaborChartOption(
        laborTab,
        headlineCpi,
        wageSeries,
        unemploymentSeries,
        dashboardCopy,
      ),
    [dashboardCopy, headlineCpi, laborTab, unemploymentSeries, wageSeries],
  );
  const fxOption = useMemo(
    () => buildFxOption(fxCurrencies, fxFilter, dashboardCopy),
    [dashboardCopy, fxCurrencies, fxFilter],
  );

  const activeStaple = useMemo(
    () =>
      stapleSeries.find((entry) => entry.id === selectedStapleId) ??
      stapleSeries[0] ??
      null,
    [selectedStapleId, stapleSeries],
  );
  const stapleOption = useMemo(
    () => buildStapleTrendOption(activeStaple, dashboardCopy),
    [activeStaple, dashboardCopy],
  );

  const realWageGap =
    wageSeries?.yoyPercent !== null &&
    wageSeries?.yoyPercent !== undefined &&
    headlineCpi?.yoyPercent !== null &&
    headlineCpi?.yoyPercent !== undefined
      ? Number((wageSeries.yoyPercent - headlineCpi.yoyPercent).toFixed(2))
      : null;

  let activeBlsChartOption = cpiOption;
  let activeBlsEmptyMessage = macroCopy.noData;
  if (hasLiveBls && blsView === "categories") {
    activeBlsChartOption = categoryBarOption;
    activeBlsEmptyMessage = dashboardCopy.emptyCategories;
  } else if (hasLiveBls && blsView === "labor") {
    activeBlsChartOption = laborOption;
    activeBlsEmptyMessage = dashboardCopy.emptyLabor;
  }

  return (
    <section aria-label={dashboardCopy.sectionAria} className="space-y-5">
      <AnalyticsSectionHeader
        eyebrow={macroCopy.eyebrow}
        title={dashboardCopy.title}
        description={dashboardCopy.description}
        action={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {macro?.blsUpdatedLabel ? (
              <span className="rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1 font-semibold text-[var(--sm-text-secondary)]">
                {formatMessage(dashboardCopy.blsUpdated, {
                  label: macro.blsUpdatedLabel,
                })}
              </span>
            ) : null}
            <a
              href="https://www.bls.gov/"
              target="_blank"
              rel="noreferrer"
              className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              {macroCopy.blsSource}
            </a>
            {hasFx ? (
              <a
                href="https://www.frankfurter.dev/"
                target="_blank"
                rel="noreferrer"
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
              >
                {dashboardCopy.ecbFx}
              </a>
            ) : null}
          </div>
        }
      />

      <div
        className={
          hasStaples
            ? "grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(21rem,0.75fr)] xl:items-stretch"
            : "grid gap-6"
        }
      >
        <AnalyticsChartCard
          eyebrow={dashboardCopy.blsEyebrow}
          title={macroCopy.title}
          description={getBlsTabDescription(
            hasLiveBls ? blsView : "cpi",
            laborTab,
            macroCopy.description,
            dashboardCopy,
          )}
          className="h-full"
          controls={
            hasLiveBls ? (
              <div className="inline-flex flex-wrap gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5 text-xs">
                {(
                  [
                    { key: "cpi", label: dashboardCopy.tabCpi },
                    { key: "categories", label: dashboardCopy.tabCategories },
                    ...(hasLaborData
                      ? ([{ key: "labor", label: dashboardCopy.tabLabor }] as const)
                      : []),
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setBlsView(tab.key)}
                    className={[
                      "cursor-pointer whitespace-nowrap rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                      blsView === tab.key
                        ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                        : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1.5 text-xs text-[var(--sm-text-secondary)]">
                <Switch
                  size="small"
                  checked={percentMode}
                  onChange={setPercentMode}
                  aria-label={`${macroCopy.title}: ${percentMode ? macroCopy.percent : macroCopy.value}`}
                />
                <span className="font-semibold">
                  {percentMode ? macroCopy.percent : macroCopy.value}
                </span>
              </div>
            )
          }
        >
          <div className="space-y-4">
            {hasLiveBls ? (
              <BlsHeadlineStrip
                headlineCpi={headlineCpi}
                realWageGap={realWageGap}
                wageSeries={wageSeries}
                unemploymentSeries={unemploymentSeries}
                dashboardCopy={dashboardCopy}
              />
            ) : null}

            {hasLiveBls && blsView === "cpi" ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex flex-wrap gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
                  {(
                    [
                      { key: "core", label: dashboardCopy.presetCore },
                      { key: "shopping", label: dashboardCopy.presetShopping },
                      { key: "autoHealth", label: dashboardCopy.presetAutoHealth },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setCpiPreset(option.key)}
                      className={[
                        "cursor-pointer whitespace-nowrap rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                        cpiPreset === option.key
                          ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                          : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-[var(--sm-text-secondary)]">
                  <Switch
                    size="small"
                    checked={percentMode}
                    onChange={setPercentMode}
                    aria-label={`${macroCopy.title}: ${percentMode ? macroCopy.percent : macroCopy.value}`}
                  />
                  <span className="font-semibold">
                    {percentMode ? macroCopy.percent : macroCopy.value}
                  </span>
                </div>
              </div>
            ) : null}

            {hasLiveBls && blsView === "labor" ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="inline-flex flex-wrap gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
                  {(
                    [
                      { key: "wages", label: dashboardCopy.laborWages },
                      { key: "unemployment", label: dashboardCopy.laborUnemployment },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setLaborTab(option.key)}
                      className={[
                        "cursor-pointer whitespace-nowrap rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                        laborTab === option.key
                          ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                          : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <ModernChartSurface
              option={activeBlsChartOption}
              height={285}
              emptyMessage={activeBlsEmptyMessage}
            />
          </div>
        </AnalyticsChartCard>

        {hasStaples ? (
          <AnalyticsChartCard
            eyebrow={dashboardCopy.staplesEyebrow}
            title={dashboardCopy.staplesTitle}
            description={dashboardCopy.staplesDescription}
            className="h-full"
            controls={
              activeStaple ? (
                <div className="sm-numeral flex items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs">
                  <span className="font-bold text-[var(--sm-text)]">
                    {formatStaplePrice(
                      activeStaple.latestValue,
                      activeStaple.unit,
                    )}
                    <span className="ml-0.5 font-medium text-[var(--sm-text-muted)]">
                      {activeStaple.unit ?? ""}
                    </span>
                  </span>
                  {activeStaple.yoyPercent !== null ? (
                    <span
                      className={[
                        "font-bold",
                        activeStaple.yoyPercent <= 0
                          ? "text-[var(--sm-accent-emerald)]"
                          : "text-[var(--sm-accent-coral)]",
                      ].join(" ")}
                    >
                      {formatDeltaPercent(activeStaple.yoyPercent)}
                    </span>
                  ) : null}
                </div>
              ) : null
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {stapleSeries.map((staple) => {
                  const isSelected = activeStaple?.id === staple.id;
                  const isCooling = (staple.yoyPercent ?? 0) <= 0;

                  return (
                    <button
                      key={staple.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedStapleId(staple.id)}
                      className={[
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs transition",
                        isSelected
                          ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] font-bold text-[var(--sm-text)]"
                          : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] font-medium text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <span>{resolveSeriesLabel(staple.id, staple.shortLabel, dashboardCopy)}</span>
                      <span className="sm-numeral text-[11px] font-semibold text-[var(--sm-text)]">
                        {formatStaplePrice(staple.latestValue, staple.unit)}
                      </span>
                      {staple.yoyPercent !== null ? (
                        <span
                          className={[
                            "sm-numeral text-[10px] font-bold",
                            isCooling
                              ? "text-[var(--sm-accent-emerald)]"
                              : "text-[var(--sm-accent-coral)]",
                          ].join(" ")}
                        >
                          {formatDeltaPercent(staple.yoyPercent)}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <ModernChartSurface
                option={stapleOption}
                height={260}
                emptyMessage={dashboardCopy.staplesEmpty}
              />
            </div>
          </AnalyticsChartCard>
        ) : null}
      </div>

      {hasFx ? (
        <AnalyticsChartCard
          eyebrow={dashboardCopy.fxEyebrow}
          title={
            fxFilter === "all"
              ? dashboardCopy.fxTitleAll
              : formatMessage(dashboardCopy.fxTitleSingle, { code: fxFilter })
          }
          description={
            macro?.fxDate
              ? formatMessage(dashboardCopy.fxDescriptionWithDate, {
                  date: macro.fxDate,
                })
              : dashboardCopy.fxDescriptionFallback
          }
          controls={
            <div className="inline-flex flex-wrap gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5 text-xs">
              {(["all", "EUR", "GBP", "JPY", "CAD", "CNY"] as const).map(
                (code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setFxFilter(code)}
                    className={[
                      "cursor-pointer whitespace-nowrap rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                      fxFilter === code
                        ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                        : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {code === "all" ? dashboardCopy.fxAllButton : code}
                  </button>
                ),
              )}
            </div>
          }
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:items-center">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-1">
              {fxCurrencies.map((currency) => {
                const isPositive = (currency.change90dPercent ?? 0) >= 0;
                const isSelected = fxFilter === currency.code;
                return (
                  <button
                    key={currency.code}
                    type="button"
                    onClick={() =>
                      setFxFilter(isSelected ? "all" : currency.code)
                    }
                    className={[
                      "flex cursor-pointer items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border px-3 py-2 text-left transition",
                      isSelected
                        ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
                        : "border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] hover:border-[var(--sm-border-strong)]",
                    ].join(" ")}
                  >
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--sm-text-muted)]">
                      USD/{currency.code}
                    </span>
                    <span className="sm-numeral text-xs font-bold text-[var(--sm-text)]">
                      {currency.symbol}
                      {formatFxRate(currency.latestRate, currency.code)}
                    </span>
                    <span
                      className={[
                        "sm-numeral text-[11px] font-semibold",
                        isPositive
                          ? "text-[var(--sm-accent-emerald)]"
                          : "text-[var(--sm-accent-coral)]",
                      ].join(" ")}
                    >
                      {formatDeltaPercent(currency.change90dPercent)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0">
              <ModernChartSurface
                option={fxOption}
                height={235}
                emptyMessage={dashboardCopy.fxEmpty}
              />
            </div>
          </div>
        </AnalyticsChartCard>
      ) : null}
    </section>
  );
}
