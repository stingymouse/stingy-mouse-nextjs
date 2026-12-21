"use client";

import { Switch } from "antd";
import { useState } from "react";

import {
  ModernChartSurface,
  type ModernChartLineSeries,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
} from "@/components/page/shared/analytics-primitives";
import {
  type BlsSeriesSummary,
  type FxCurrencyCode,
  type FxCurrencySummary,
  type HomeMacroSnapshot,
  computeYoYSeries,
} from "@/lib/macro-data";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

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

type CpiPreset = "core" | "shopping" | "autoHealth";
type LaborTab = "wages" | "unemployment";
type FxFilter = "all" | FxCurrencyCode;

const LINE_PALETTE = [
  "#00b3b3",
  "#38bdf8",
  "#f59e0b",
  "#10b981",
  "#f87171",
  "#a78bfa",
];

function formatDeltaPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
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
            "value" in row && typeof row.value === "string" ? Number(row.value) : null;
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
              const percent = ((row.value - previous.value) / previous.value) * 100;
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

  return {
    chart: "line",
    data: lines.map((line, index) => ({
      id: line.name,
      color: LINE_PALETTE[index % LINE_PALETTE.length],
      data: line.values.map(([date, value]) => ({ x: date, y: value })),
    })),
    ...(percentMode ? { yTitle: "%" } : {}),
  };
}

function buildBlsCpiLineOption(
  seriesList: BlsSeriesSummary[],
  preset: CpiPreset,
  percentMode: boolean,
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
      id: entry.shortLabel,
      color: LINE_PALETTE[index % LINE_PALETTE.length],
      data: points.map((pt) => ({ x: pt.date, y: pt.value })),
    });
  }

  if (!lines.length) {
    return null;
  }

  return {
    chart: "line",
    data: lines,
    yTitle: percentMode ? "YoY %" : "CPI Index",
  };
}

function buildCategoryYoYBarOption(
  cpiSeries: BlsSeriesSummary[],
): ModernChartOption | null {
  const rows = cpiSeries
    .filter((entry) => entry.yoyPercent !== null)
    .sort((left, right) => (right.yoyPercent ?? 0) - (left.yoyPercent ?? 0))
    .map((entry) => ({
      category: entry.shortLabel,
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
    xTitle: "YoY %",
    data: rows,
  };
}

function buildLaborChartOption(
  laborTab: LaborTab,
  headlineCpi: BlsSeriesSummary | null,
  wageSeries: BlsSeriesSummary | null,
  unemploymentSeries: BlsSeriesSummary | null,
): ModernChartOption | null {
  if (laborTab === "unemployment") {
    if (!unemploymentSeries?.points.length) {
      return null;
    }

    return {
      chart: "line",
      enableArea: true,
      yTitle: "Rate %",
      data: [
        {
          id: "Unemployment Rate",
          color: "#38bdf8",
          data: unemploymentSeries.points.map((pt) => ({ x: pt.date, y: pt.value })),
        },
      ],
    };
  }

  const series: ModernChartLineSeries[] = [];
  if (wageSeries?.points.length) {
    const wageYoY = computeYoYSeries(wageSeries.points);
    if (wageYoY.length) {
      series.push({
        id: "Hourly Wage YoY %",
        color: "#10b981",
        data: wageYoY.map((pt) => ({ x: pt.date, y: pt.value })),
      });
    }
  }
  if (headlineCpi?.points.length) {
    const cpiYoY = computeYoYSeries(headlineCpi.points);
    if (cpiYoY.length) {
      series.push({
        id: "Headline CPI YoY %",
        color: "#f59e0b",
        data: cpiYoY.map((pt) => ({ x: pt.date, y: pt.value })),
      });
    }
  }

  if (!series.length) {
    return null;
  }

  return {
    chart: "line",
    yTitle: "YoY %",
    data: series,
  };
}

function buildFxLineOption(
  currencies: FxCurrencySummary[],
  filter: FxFilter,
): ModernChartOption | null {
  if (!currencies.length) {
    return null;
  }

  if (filter !== "all") {
    const selected = currencies.find((item) => item.code === filter);
    if (!selected?.points.length) {
      return null;
    }

    return {
      chart: "line",
      enableArea: true,
      yTitle: `USD / ${selected.code}`,
      data: [
        {
          id: `1 USD in ${selected.code}`,
          color: "#00b3b3",
          data: selected.points.map((pt) => ({ x: pt.date, y: pt.rate })),
        },
      ],
    };
  }

  return {
    chart: "line",
    yTitle: "Indexed (Base 100)",
    data: currencies.map((currency, index) => ({
      id: currency.code,
      color: LINE_PALETTE[index % LINE_PALETTE.length],
      data: currency.points.map((pt) => ({ x: pt.date, y: pt.indexed })),
    })),
  };
}

function buildStapleTrendOption(
  staple: BlsSeriesSummary | null,
): ModernChartOption | null {
  if (!staple?.points.length) {
    return null;
  }

  return {
    chart: "line",
    enableArea: true,
    yTitle: "USD",
    data: [
      {
        id: staple.label,
        color: "#00b3b3",
        data: staple.points.map((pt) => ({ x: pt.date, y: pt.value })),
      },
    ],
  };
}

export function HomeMacroDashboard({
  macro,
  backendInflationSeries,
  macroCopy,
}: HomeMacroDashboardProps) {
  const [percentMode, setPercentMode] = useState(true);
  const [cpiPreset, setCpiPreset] = useState<CpiPreset>("core");
  const [laborTab, setLaborTab] = useState<LaborTab>("wages");
  const [fxFilter, setFxFilter] = useState<FxFilter>("all");
  const [selectedStapleId, setSelectedStapleId] = useState<string>("APU0000708111");

  const cpiSeries = macro?.cpiSeries ?? [];
  const stapleSeries = macro?.stapleSeries ?? [];
  const fxCurrencies = macro?.fxCurrencies ?? [];
  const headlineCpi = cpiSeries.find((entry) => entry.id === "CUUR0000SA0") ?? null;
  const wageSeries = macro?.wageSeries ?? null;
  const unemploymentSeries = macro?.unemploymentSeries ?? null;

  const hasLiveBls = cpiSeries.length > 0;
  const hasRichMacro =
    hasLiveBls ||
    stapleSeries.length > 0 ||
    fxCurrencies.length > 0 ||
    Boolean(unemploymentSeries) ||
    Boolean(wageSeries);

  const cpiOption = hasLiveBls
    ? buildBlsCpiLineOption(cpiSeries, cpiPreset, percentMode)
    : buildBackendInflationOption(
        backendInflationSeries,
        percentMode,
        macroCopy.seriesFallback,
      );
  const categoryBarOption = buildCategoryYoYBarOption(cpiSeries);
  const laborOption = buildLaborChartOption(
    laborTab,
    headlineCpi,
    wageSeries,
    unemploymentSeries,
  );
  const fxOption = buildFxLineOption(fxCurrencies, fxFilter);

  const activeStaple =
    stapleSeries.find((entry) => entry.id === selectedStapleId) ??
    stapleSeries[0] ??
    null;
  const stapleOption = buildStapleTrendOption(activeStaple);

  const realWageGap =
    wageSeries?.yoyPercent !== null &&
    wageSeries?.yoyPercent !== undefined &&
    headlineCpi?.yoyPercent !== null &&
    headlineCpi?.yoyPercent !== undefined
      ? Number((wageSeries.yoyPercent - headlineCpi.yoyPercent).toFixed(2))
      : null;

  const eurRate = fxCurrencies.find((item) => item.code === "EUR") ?? null;
  const jpyRate = fxCurrencies.find((item) => item.code === "JPY") ?? null;

  return (
    <section aria-label="Consumer Macro Intelligence" className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow={macroCopy.eyebrow}
        title="Inflation, Purchasing Power & Global Price Context"
        description="Official U.S. Bureau of Labor Statistics consumer price indices, retail staple prices, wage trends, and European Central Bank FX benchmarks."
        action={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {macro?.blsUpdatedLabel ? (
              <span className="rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1 font-semibold text-[var(--sm-text-secondary)]">
                BLS · {macro.blsUpdatedLabel}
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
            <a
              href="https://www.frankfurter.dev/"
              target="_blank"
              rel="noreferrer"
              className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              ECB FX
            </a>
          </div>
        }
      />

      {hasRichMacro ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnalyticsKpiCard
            label="Headline CPI (YoY)"
            value={formatDeltaPercent(headlineCpi?.yoyPercent ?? null)}
            detail={
              headlineCpi?.latestValue
                ? `Index ${headlineCpi.latestValue.toFixed(1)} · BLS`
                : "U.S. city average · BLS"
            }
            accent={
              (headlineCpi?.yoyPercent ?? 0) > 3
                ? "coral"
                : (headlineCpi?.yoyPercent ?? 0) > 2
                  ? "amber"
                  : "emerald"
            }
          />
          <AnalyticsKpiCard
            label="Real Wage Gap"
            value={formatDeltaPercent(realWageGap)}
            detail={
              wageSeries?.latestValue
                ? `Avg $${wageSeries.latestValue.toFixed(2)}/hr (${formatDeltaPercent(wageSeries.yoyPercent)} YoY)`
                : "Hourly earnings vs. CPI · BLS"
            }
            accent={realWageGap !== null && realWageGap >= 0 ? "emerald" : "coral"}
          />
          <AnalyticsKpiCard
            label="U.S. Unemployment"
            value={
              unemploymentSeries?.latestValue !== null &&
              unemploymentSeries?.latestValue !== undefined
                ? `${unemploymentSeries.latestValue.toFixed(1)}%`
                : "—"
            }
            detail={
              unemploymentSeries?.latestLabel
                ? `Seasonally adjusted · ${unemploymentSeries.latestLabel}`
                : "BLS labor force survey"
            }
            accent="ocean"
          />
          <AnalyticsKpiCard
            label="USD Global Snapshot"
            value={eurRate ? `${eurRate.symbol}${formatFxRate(eurRate.latestRate, "EUR")}` : "—"}
            detail={
              jpyRate
                ? `1 USD = ${jpyRate.symbol}${formatFxRate(jpyRate.latestRate, "JPY")} JPY · ECB`
                : "ECB daily reference rates"
            }
            accent="brand"
          />
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.75fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow="BLS CPI Explorer"
          title={macroCopy.title}
          description={macroCopy.description}
          className="h-full"
          controls={
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {hasLiveBls ? (
                <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
                  {(
                    [
                      { key: "core", label: "Essentials" },
                      { key: "shopping", label: "Shopping & Tech" },
                      { key: "autoHealth", label: "Auto & Health" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setCpiPreset(option.key)}
                      className={[
                        "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                        cpiPreset === option.key
                          ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                          : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1.5 text-[var(--sm-text-secondary)]">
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
          }
        >
          <ModernChartSurface
            option={cpiOption}
            height={300}
            emptyMessage={macroCopy.noData}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Category Pressure"
          title="12-Month Inflation by Category"
          description="Compare which shopping categories are rising fastest versus cooling down."
          className="h-full"
        >
          <ModernChartSurface
            option={categoryBarOption}
            height={300}
            emptyMessage="Category CPI breakdown is temporarily unavailable."
          />
        </AnalyticsChartCard>
      </div>

      {hasRichMacro ? (
        <div className="grid gap-6 xl:grid-cols-2 xl:items-stretch">
          <AnalyticsChartCard
            eyebrow="Purchasing Power"
            title={
              laborTab === "wages"
                ? "Hourly Wage Growth vs. Headline CPI"
                : "U.S. Unemployment Rate Trend"
            }
            description={
              laborTab === "wages"
                ? "When hourly earnings growth stays above CPI inflation, household purchasing power expands."
                : "Monthly seasonally adjusted U.S. unemployment rate from the Bureau of Labor Statistics."
            }
            className="h-full"
            controls={
              <div className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5 text-xs">
                {(
                  [
                    { key: "wages", label: "Wages vs. CPI" },
                    { key: "unemployment", label: "Unemployment" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setLaborTab(option.key)}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-3 py-1 font-semibold transition",
                      laborTab === option.key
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
              option={laborOption}
              height={280}
              emptyMessage="BLS wage and labor series are temporarily unavailable."
            />
          </AnalyticsChartCard>

          <AnalyticsChartCard
            eyebrow="Global Import Context"
            title="USD Global Purchasing Power (90-Day ECB FX)"
            description={
              macro?.fxDate
                ? `Daily European Central Bank reference rates through ${macro.fxDate}.`
                : "90-day USD exchange rate movement across major international shopping currencies."
            }
            className="h-full"
            controls={
              <div className="inline-flex flex-wrap rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5 text-xs">
                {(["all", "EUR", "GBP", "JPY", "CAD", "CNY"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setFxFilter(code)}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 font-semibold transition",
                      fxFilter === code
                        ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                        : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {code === "all" ? "Indexed" : code}
                  </button>
                ))}
              </div>
            }
          >
            <div className="space-y-4">
              <ModernChartSurface
                option={fxOption}
                height={230}
                emptyMessage="ECB currency rates are temporarily unavailable."
              />

              {fxCurrencies.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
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
                          "cursor-pointer rounded-[var(--sm-radius-md)] border px-2.5 py-2 text-left transition",
                          isSelected
                            ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
                            : "border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] hover:border-[var(--sm-border-strong)]",
                        ].join(" ")}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                          USD/{currency.code}
                        </p>
                        <p className="sm-numeral mt-0.5 text-sm font-bold text-[var(--sm-text)]">
                          {currency.symbol}
                          {formatFxRate(currency.latestRate, currency.code)}
                        </p>
                        <p
                          className={[
                            "sm-numeral mt-0.5 text-[11px] font-semibold",
                            isPositive
                              ? "text-[var(--sm-accent-emerald)]"
                              : "text-[var(--sm-accent-coral)]",
                          ].join(" ")}
                        >
                          {formatDeltaPercent(currency.change90dPercent)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </AnalyticsChartCard>
        </div>
      ) : null}

      {stapleSeries.length > 0 ? (
        <AnalyticsChartCard
          eyebrow="BLS Average Retail Prices"
          title="Everyday Consumer Price Basket"
          description="Select any household staple to inspect its 3-year U.S. city average retail price trajectory."
          controls={
            activeStaple ? (
              <div className="sm-numeral flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5 text-xs">
                <span className="font-semibold text-[var(--sm-text-secondary)]">
                  {activeStaple.label}:
                </span>
                <span className="font-bold text-[var(--sm-text)]">
                  {formatStaplePrice(activeStaple.latestValue, activeStaple.unit)}{" "}
                  {activeStaple.unit ?? ""}
                </span>
                {activeStaple.yoyPercent !== null ? (
                  <span
                    className={[
                      "rounded-[var(--sm-radius-pill)] px-2 py-0.5 text-[11px] font-bold",
                      activeStaple.yoyPercent <= 0
                        ? "bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]"
                        : "bg-[var(--sm-surface-subtle)] text-[var(--sm-accent-coral)]",
                    ].join(" ")}
                  >
                    {formatDeltaPercent(activeStaple.yoyPercent)} YoY
                  </span>
                ) : null}
              </div>
            ) : null
          }
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-center">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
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
                      "cursor-pointer rounded-[var(--sm-radius-md)] border p-3 text-left transition",
                      isSelected
                        ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] shadow-2xs"
                        : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)]",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-bold text-[var(--sm-text)]">
                        {staple.shortLabel}
                      </span>
                      {staple.yoyPercent !== null ? (
                        <span
                          className={[
                            "sm-numeral shrink-0 text-[11px] font-bold",
                            isCooling
                              ? "text-[var(--sm-accent-emerald)]"
                              : "text-[var(--sm-accent-coral)]",
                          ].join(" ")}
                        >
                          {formatDeltaPercent(staple.yoyPercent)}
                        </span>
                      ) : null}
                    </div>
                    <p className="sm-numeral mt-1.5 text-base font-bold text-[var(--sm-text)]">
                      {formatStaplePrice(staple.latestValue, staple.unit)}
                      <span className="ml-1 text-[11px] font-medium text-[var(--sm-text-muted)]">
                        {staple.unit ?? ""}
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0">
              <ModernChartSurface
                option={stapleOption}
                height={265}
                emptyMessage="Price basket history is temporarily unavailable."
              />
            </div>
          </div>
        </AnalyticsChartCard>
      ) : null}
    </section>
  );
}
