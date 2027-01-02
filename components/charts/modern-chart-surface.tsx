"use client";

import { useEffect, useRef, useState } from "react";
import type { RadialBarGroup } from "modern-charts/radial-bar";
import type {
  BuiltInLayerExtensionContext,
  LabelDescriptor,
  LegendItem,
  ScaleAxisConfig,
  ScatterSeries,
  ScatterSymbolType,
} from "modern-charts/scatter";

import { SleepingMouseIllustration } from "@/components/page/shared/empty-state-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { useTheme } from "@/components/providers/theme-provider";
import { createScatterXCrosshair, type ScatterXCrosshairOptions } from "./scatter-x-crosshair";

export type ModernChartBarOption = {
  chart: "bar";
  data: Array<Record<string, unknown>>;
  indexBy: string;
  keys?: string[];
  groupMode?: "grouped" | "stacked";
  layout?: "vertical" | "horizontal";
  xTitle?: string;
  yTitle?: string;
  title?: string;
};

export type ModernChartLineSeries = {
  id: string;
  color?: string;
  data: Array<
    { x: string | number | Date; y: number } & Record<string, unknown>
  >;
};

export type ModernChartLineOption = {
  chart: "line";
  data: ModernChartLineSeries[];
  enableArea?: boolean;
  hidePoints?: boolean;
  markers?: Array<Record<string, unknown>>;
  tooltipFormatter?: (
    payload: Record<string, unknown>,
  ) => string | null | undefined;
  xTickCount?: number;
  yTickCount?: number;
  yMin?: number;
  yMax?: number;
  formatYTick?: (value: number) => string;
  xTitle?: string;
  yTitle?: string;
  title?: string;
};

export type ModernChartPieDatum = {
  id: string;
  label?: string;
  value: number;
  color?: string;
} & Record<string, unknown>;

export type ModernChartPieOption = {
  chart: "pie";
  data: ModernChartPieDatum[];
  innerRadius?: number;
  enableArcLinkLabels?: boolean;
  enableArcLabels?: boolean;
  arcLinkLabelsSkipAngle?: number;
  enableLegend?: boolean;
  title?: string;
};

export type ModernChartGaugeDatum = {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
};

export type ModernChartGaugeOption = {
  chart: "gauge";
  data: ModernChartGaugeDatum[];
  min?: number;
  max?: number;
  title?: string;
};

export type ModernChartRadialBarOption = {
  chart: "radial-bar";
  data: RadialBarGroup[];
  minValue: number;
  maxValue: number;
  startAngle: number;
  endAngle: number;
};

export type ModernChartScatterSeries = {
  id: string;
  color?: string;
  symbol?: ScatterSymbolType;
  data: Array<{
    x: number;
    y: number;
    size?: number;
    label?: string;
  } & Record<string, unknown>>;
};

export type ModernChartScatterOption = {
  chart: "scatter";
  data: ModernChartScatterSeries[];
  enableLabels?: boolean;
  markers?: Array<Record<string, unknown>>;
  xScale?: Partial<ScaleAxisConfig>;
  yScale?: Partial<ScaleAxisConfig>;
  formatXTick?: (value: number) => string;
  formatYTick?: (value: number) => string;
  xCrosshair?: ScatterXCrosshairOptions;
  xTitle?: string;
  yTitle?: string;
  title?: string;
};

export type ModernChartRadarOption = {
  chart: "radar";
  data: Array<Record<string, unknown>>;
  indexBy: string;
  keys?: string[];
  title?: string;
};

export type ModernChartOption =
  | ModernChartBarOption
  | ModernChartLineOption
  | ModernChartPieOption
  | ModernChartGaugeOption
  | ModernChartRadialBarOption
  | ModernChartScatterOption
  | ModernChartRadarOption;

type ModernChartSurfaceProps = {
  option: ModernChartOption | null;
  height?: number;
  loading?: boolean;
  emptyMessage?: string;
  onPointClick?: (params: unknown) => void;
  onPointHover?: (params: unknown | null) => void;
};

const TAG_BY_CHART = {
  bar: "mc-bar-chart",
  line: "mc-line-chart",
  pie: "mc-pie-chart",
  gauge: "mc-gauge-chart",
  "radial-bar": "mc-radial-bar-chart",
  scatter: "mc-scatter-chart",
  radar: "mc-radar-chart",
} as const;

const MODULE_LOADERS: Record<
  keyof typeof TAG_BY_CHART,
  () => Promise<unknown>
> = {
  bar: () => import("modern-charts/bar"),
  line: () => import("modern-charts/line"),
  pie: () => import("modern-charts/pie"),
  gauge: () => import("modern-charts/gauge"),
  "radial-bar": () => import("modern-charts/radial-bar"),
  scatter: () => import("modern-charts/scatter"),
  radar: () => import("modern-charts/radar"),
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:$|[T\s])/;
const CHART_TRANSITION_MS = 140;
const MULTI_YEAR_SPAN_MS = 270 * 24 * 60 * 60 * 1000;

function spansMultipleYears(series: ModernChartLineSeries[]): boolean {
  let minTime = Infinity;
  let maxTime = -Infinity;

  for (const entry of series) {
    for (const pt of entry.data) {
      const value = pt?.x;
      if (value === undefined || value === null) {
        continue;
      }
      const timestamp =
        value instanceof Date ? value.getTime() : new Date(String(value)).getTime();
      if (Number.isNaN(timestamp)) {
        continue;
      }
      if (timestamp < minTime) {
        minTime = timestamp;
      }
      if (timestamp > maxTime) {
        maxTime = timestamp;
      }
    }
  }

  return Number.isFinite(minTime) && Number.isFinite(maxTime)
    ? maxTime - minTime >= MULTI_YEAR_SPAN_MS
    : false;
}

function buildLineAxisTickFormatter(
  includeYear: boolean,
  formatYTick?: (value: number) => string,
) {
  const dateFormatter = includeYear
    ? new Intl.DateTimeFormat(undefined, {
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    text: string,
    descriptor?: { datum?: { axis?: string; value?: unknown } },
  ) => {
    const axis = descriptor?.datum?.axis;
    const value = descriptor?.datum?.value;

    if (axis === "x" && dateFormatter) {
      if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
        return text;
      }
      return dateFormatter.format(value);
    }

    if (
      axis === "y" &&
      formatYTick &&
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      return formatYTick(value);
    }

    return text;
  };
}

function isTimeLikeLineSeries(series: ModernChartLineSeries[]): boolean {
  const sampleValues: Array<string | number | Date> = [];
  for (const entry of series) {
    for (const pt of entry.data) {
      if (pt && pt.x !== undefined && pt.x !== null) {
        sampleValues.push(pt.x);
        if (sampleValues.length >= 4) {
          break;
        }
      }
    }
    if (sampleValues.length >= 4) {
      break;
    }
  }

  if (!sampleValues.length) {
    return false;
  }

  return sampleValues.every(
    (value) =>
      value instanceof Date ||
      (typeof value === "string" &&
        ISO_DATE_RE.test(value) &&
        !Number.isNaN(new Date(value).getTime())),
  );
}

function getMaxLineSeriesPoints(series: ModernChartLineSeries[]): number {
  let maxLen = 0;
  for (const entry of series) {
    if (entry.data.length > maxLen) {
      maxLen = entry.data.length;
    }
  }
  return maxLen;
}

// Temporary workaround for https://github.com/jingcai86/modern-charts/issues/372:
// modern-charts' autoSize pass skips Y-axis tick measurement and locks margin.left to 52px.
function estimateHorizontalBarLeftMargin(option: ModernChartBarOption): number {
  let maxChars = 0;
  for (const row of option.data) {
    const raw = row[option.indexBy];
    if (raw !== undefined && raw !== null) {
      const len = String(raw).length;
      if (len > maxChars) {
        maxChars = len;
      }
    }
  }
  return Math.min(136, Math.max(68, Math.ceil(maxChars * 7.4) + 26));
}

function matchScatterLegendSymbols({
  data,
  items,
}: BuiltInLayerExtensionContext<ScatterSeries[], LegendItem>) {
  const symbols = new Map(data.map((series) => [series.id, series.symbol]));

  for (const { item, mark } of items) {
    if (item.kind === "marker") continue;

    const symbol = symbols.get(item.id);
    const swatch = mark.querySelector<SVGRectElement>("rect.mc-legend-swatch");
    if (!swatch) continue;

    if (symbol === "circle") {
      const radius = Math.min(
        Number(swatch.getAttribute("width")),
        Number(swatch.getAttribute("height")),
      ) / 2;
      swatch.setAttribute("rx", String(radius));
      swatch.setAttribute("ry", String(radius));
    } else if (symbol === "diamond") {
      swatch.style.transformBox = "fill-box";
      swatch.style.transformOrigin = "center";
      swatch.style.transform = `rotate(45deg) scale(${Math.SQRT1_2})`;
    }
  }
}

function buildChartConfigs(option: ModernChartOption): Array<Record<string, unknown>> {
  switch (option.chart) {
    case "bar": {
      const isHorizontal = option.layout === "horizontal";
      const multiKey = (option.keys?.length ?? 1) > 1;
      const leftMargin = isHorizontal ? estimateHorizontalBarLeftMargin(option) : null;
      const horizontalBottom =
        (option.xTitle ? 48 : 32) + (multiKey ? 28 : 0);
      const horizontalTop = option.title ? 38 : 16;

      return [
        {
          data: option.data,
          indexBy: option.indexBy,
          ...(option.keys ? { keys: option.keys } : {}),
          ...(option.groupMode ? { groupMode: option.groupMode } : {}),
          ...(option.layout ? { layout: option.layout } : {}),
          ...(option.xTitle ? { xTitle: option.xTitle } : {}),
          ...(option.yTitle ? { yTitle: option.yTitle } : {}),
          ...(option.title ? { title: option.title } : {}),
          ...(isHorizontal && leftMargin !== null
            ? {
                autoSize: false,
                margin: {
                  top: horizontalTop,
                  right: 20,
                  bottom: horizontalBottom,
                  left: leftMargin,
                },
                xScale: { type: "linear", tickCount: 5 },
              }
            : { yScale: { type: "linear", tickCount: 5 } }),
          enableLabels: false,
          labels: [
            {
              target: "axis-tick",
              overflow: {
                strategy: "truncate",
                maxWidth: leftMargin !== null ? Math.max(54, leftMargin - 14) : 110,
                enableTooltip: true,
              },
            },
          ],
          legend: {
            enabled: multiKey,
            position: "bottom",
            wrap: true,
            maxItemWidth: 130,
            itemGap: 12,
            rowGap: 6,
          },
        },
      ];
    }
    case "line": {
      const isTime = isTimeLikeLineSeries(option.data);
      const includeYear = isTime && spansMultipleYears(option.data);
      const axisTickFormatter =
        includeYear || option.formatYTick
          ? buildLineAxisTickFormatter(includeYear, option.formatYTick)
          : undefined;
      const maxPoints = getMaxLineSeriesPoints(option.data);
      const shouldHidePoints =
        option.hidePoints !== undefined ? option.hidePoints : maxPoints > 12;
      const layers = shouldHidePoints
        ? ["grid", "axes", "areas", "lines", "markers", "slices", "legends"]
        : ["grid", "axes", "areas", "lines", "points", "markers", "slices", "legends"];

      return [
        {
          data: option.data,
          ...(option.enableArea ? { enableArea: true } : {}),
          enablePointLabels: false,
          pointSize: shouldHidePoints ? 0 : 6,
          layers,
          ...(option.markers?.length ? { markers: option.markers } : {}),
          ...(option.tooltipFormatter
            ? { tooltip: { formatter: option.tooltipFormatter } }
            : {}),
          ...(option.xTitle ? { xTitle: option.xTitle } : {}),
          ...(option.yTitle ? { yTitle: option.yTitle } : {}),
          ...(option.title ? { title: option.title } : {}),
          xScale: isTime
            ? { type: "time", tickCount: option.xTickCount ?? 5 }
            : { type: "point", tickCount: option.xTickCount ?? 5 },
          yScale: {
            type: "linear",
            tickCount: option.yTickCount ?? 5,
            ...(typeof option.yMin === "number" ? { min: option.yMin, nice: false } : {}),
            ...(typeof option.yMax === "number" ? { max: option.yMax, nice: false } : {}),
          },
          // Scope overflow strictly to axis ticks so modern-charts never turns on per-point data labels.
          labels: [
            {
              target: "axis-tick",
              ...(axisTickFormatter ? { formatter: axisTickFormatter } : {}),
              overflow: isTime
                ? { strategy: "truncate", maxWidth: 96, enableTooltip: true }
                : {
                    strategy: "both",
                    maxRotation: -35,
                    maxWidth: 84,
                    enableTooltip: true,
                  },
            },
          ],
          legend: {
            enabled: option.data.length > 1,
            position: "bottom",
            wrap: true,
            maxItemWidth: 140,
            itemGap: 12,
            rowGap: 6,
          },
        },
      ];
    }
    case "pie": {
      const showLegend = option.enableLegend ?? false;
      const showLinkLabels = option.enableArcLinkLabels ?? true;
      const skipAngle = option.arcLinkLabelsSkipAngle ?? 12;
      return [
        {
          data: option.data,
          ...(typeof option.innerRadius === "number"
            ? { innerRadius: option.innerRadius }
            : {}),
          ...(option.title ? { title: option.title } : {}),
          enableArcLinkLabels: showLinkLabels,
          enableArcLabels: option.enableArcLabels ?? false,
          arcLinkLabelsSkipAngle: skipAngle,
          arcLinkLabelsDiagonalLength: 10,
          arcLinkLabelsStraightLength: 12,
          labels: [
            {
              target: "arc-link",
              overflow: {
                strategy: "truncate",
                maxWidth: 88,
                enableTooltip: true,
              },
            },
          ],
          legend: showLegend
            ? {
                enabled: true,
                position: "bottom",
                wrap: true,
                maxItemWidth: 130,
                itemGap: 12,
                rowGap: 6,
              }
            : { enabled: false },
        },
      ];
    }
    case "gauge":
      return option.data.map((datum) => ({
        data: {
          ...datum,
          min: datum.min ?? option.min,
          max: datum.max ?? option.max,
        },
        ...(option.title ? { title: option.title } : {}),
      }));
    case "radial-bar":
      return [
        {
          data: option.data.map((group) => ({
            ...group,
            data: group.data.map((point) => ({
              ...point,
              // Radial Bar requires a positive datum to render its tracks.
              y: Math.max(Number.EPSILON, point.y - option.minValue),
            })),
          })),
          maxValue: option.maxValue - option.minValue,
          startAngle: option.startAngle,
          endAngle: option.endAngle,
          innerRadius: 0.48,
          enableLabels: false,
          enableTracks: true,
          enableRadialGrid: false,
          enableCircularGrid: false,
          labels: [
            {
              target: "axis-tick",
              color: "var(--sm-text-secondary)",
              formatter: (text: string, descriptor: LabelDescriptor) => {
                const tick = descriptor.datum as { value?: unknown } | undefined;
                return typeof tick?.value === "number" ? String(tick.value + option.minValue) : text;
              },
            },
          ],
          isInteractive: false,
          tooltip: false,
          legend: { enabled: false },
        },
      ];
    case "scatter": {
      const { formatXTick, formatYTick } = option;
      const matchLegend = option.data.some(({ symbol }) => symbol === "circle" || symbol === "diamond");
      return [
        {
          data: option.data,
          layerExtensions: {
            ...(matchLegend ? { legends: matchScatterLegendSymbols } : {}),
            ...(option.xCrosshair ? { nodes: createScatterXCrosshair(option.xCrosshair) } : {}),
          },
          ...(option.enableLabels !== undefined ? { enableLabels: option.enableLabels } : {}),
          ...(option.markers?.length ? { markers: option.markers } : {}),
          ...(option.xTitle ? { xTitle: option.xTitle } : {}),
          ...(option.yTitle ? { yTitle: option.yTitle } : {}),
          ...(option.title ? { title: option.title } : {}),
          ...(option.xCrosshair ? { tooltip: false } : {}),
          xScale: { type: "linear", tickCount: 5, ...option.xScale },
          yScale: { type: "linear", tickCount: 5, ...option.yScale },
          labels: [
            {
              target: "axis-tick",
              ...(formatXTick || formatYTick ? {
                formatter: (text: string, descriptor: LabelDescriptor) => {
                  const tick = descriptor.datum as { axis?: string; value?: unknown } | undefined;
                  if (typeof tick?.value !== "number") return text;

                  if (tick.axis === "x") return formatXTick?.(tick.value) ?? text;
                  if (tick.axis === "y") return formatYTick?.(tick.value) ?? text;
                  return text;
                },
              } : {}),
              overflow: {
                strategy: "truncate",
                maxWidth: 96,
                enableTooltip: true,
              },
            },
          ],
          legend: {
            enabled: option.data.length > 1,
            position: "bottom",
            wrap: true,
            maxItemWidth: 140,
            itemGap: 12,
            rowGap: 6,
          },
        },
      ];
    }
    case "radar":
      return [
        {
          data: option.data,
          indexBy: option.indexBy,
          ...(option.keys ? { keys: option.keys } : {}),
          ...(option.title ? { title: option.title } : {}),
          labels: [
            {
              target: "axis-tick",
              overflow: {
                strategy: "truncate",
                maxWidth: 96,
                enableTooltip: true,
              },
            },
          ],
          legend: {
            enabled: (option.keys?.length ?? 1) > 1,
            position: "bottom",
            wrap: true,
            maxItemWidth: 130,
          },
        },
      ];
  }
}

function findScatterPointDatum(seriesList: ModernChartScatterSeries[], clickData: object) {
  const { index, seriesId, x, y } = clickData as Record<string, unknown>;
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0) return undefined;

  // Scatter events use a global index across series and omit the source datum.
  let indexInSeries = index;
  for (const series of seriesList) {
    if (indexInSeries < series.data.length) {
      const datum = series.data[indexInSeries];
      return series.id === seriesId && datum?.x === x && datum?.y === y ? datum : undefined;
    }
    indexInSeries -= series.data.length;
  }
  return undefined;
}

function ChartLoadingOverlay({ chart }: { chart: ModernChartOption["chart"] }) {
  const locale = useLocaleOrDefault();
  const ui = getCommonMessages(locale).ui;

  return (
    <div
      role="status"
      aria-label={ui.loadingChart}
      data-testid="modern-chart-loading"
      className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface)]/85 backdrop-blur-[1px]"
    >
      {chart === "pie" ? (
        <div
          aria-hidden="true"
          className="h-24 w-24 animate-pulse rounded-full border-[14px] border-[var(--sm-brand-100)] border-t-[var(--sm-brand-500)] border-r-[var(--sm-brand-300)]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-24 w-44 items-end justify-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/70 px-4 py-3"
        >
          <span className="h-6 w-3 animate-pulse rounded-t-[2px] bg-[var(--sm-brand-300)]/60" />
          <span className="h-12 w-3 animate-pulse rounded-t-[2px] bg-[var(--sm-brand-500)]/70" />
          <span className="h-9 w-3 animate-pulse rounded-t-[2px] bg-[var(--sm-brand-300)]/70" />
          <span className="h-16 w-3 animate-pulse rounded-t-[2px] bg-[var(--sm-brand-500)]/80" />
          <span className="h-10 w-3 animate-pulse rounded-t-[2px] bg-[var(--sm-brand-300)]/60" />
        </div>
      )}
      <span className="text-xs font-semibold tracking-wide text-[var(--sm-text-muted)]">
        {ui.loadingChartEllipsis}
      </span>
    </div>
  );
}

export function ModernChartSurface({
  option,
  height = 320,
  loading = false,
  emptyMessage = "No chart data is available yet.",
  onPointClick,
  onPointHover,
}: ModernChartSurfaceProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onPointClickRef = useRef(onPointClick);
  const onPointHoverRef = useRef(onPointHover);
  const { isDark } = useTheme();
  // modern-charts resolves its theme from config.themeMode / the theme-mode
  // attribute and defaults to "light", so without this every chart keeps a
  // white surface in dark mode. Mirror the app's resolved theme instead.
  const themeMode = isDark ? "dark" : "light";
  const [rendered, setRendered] = useState<{
    option: ModernChartOption | null;
    themeMode: "light" | "dark";
  }>({ option: null, themeMode });

  const isLoading =
    Boolean(loading) ||
    (option !== null &&
      (rendered.option !== option || rendered.themeMode !== themeMode));

  useEffect(() => {
    onPointClickRef.current = onPointClick;
  }, [onPointClick]);

  useEffect(() => {
    onPointHoverRef.current = onPointHover;
  }, [onPointHover]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const container = containerRef.current;
    if (!container || !wrapper || !option) {
      return;
    }

    let disposed = false;
    let settleTimer: number | null = null;
    let resizeObserver: ResizeObserver | null = null;

    void MODULE_LOADERS[option.chart]()
      .then(() => {
        if (disposed || !containerRef.current) {
          return;
        }

        const target = containerRef.current;
        target.replaceChildren();

        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.gap = "1rem";
        row.style.width = "100%";
        row.style.height = `${height}px`;

        const manualSizedEntries: Array<{
          element: HTMLElement & { config?: unknown };
          baseConfig: Record<string, unknown>;
        }> = [];
        const initialWidth = Math.round(wrapper.clientWidth);

        for (const config of buildChartConfigs(option)) {
          const element = document.createElement(
            TAG_BY_CHART[option.chart],
          ) as HTMLElement & { config?: unknown };
          element.style.display = "block";
          element.style.flex = "1 1 0";
          element.style.minWidth = "0";
          element.style.height = "100%";

          const baseConfig: Record<string, unknown> = {
            ...config,
            themeMode,
          };
          if (config.autoSize === false) {
            manualSizedEntries.push({ element, baseConfig });
            element.config = {
              ...baseConfig,
              ...(initialWidth > 0 ? { width: initialWidth } : {}),
              height,
            };
          } else {
            element.config = baseConfig;
          }
          row.appendChild(element);
        }

        target.appendChild(row);

        if (
          manualSizedEntries.length > 0 &&
          typeof ResizeObserver !== "undefined"
        ) {
          let lastWidth = initialWidth;
          resizeObserver = new ResizeObserver((entries) => {
            if (disposed) {
              return;
            }
            const nextWidth = Math.round(
              entries[0]?.contentRect.width ?? wrapper.clientWidth,
            );
            if (nextWidth > 0 && nextWidth !== lastWidth) {
              lastWidth = nextWidth;
              for (const entry of manualSizedEntries) {
                entry.element.config = {
                  ...entry.baseConfig,
                  width: nextWidth,
                  height,
                };
              }
            }
          });
          resizeObserver.observe(wrapper);
        }

        settleTimer = window.setTimeout(() => {
          if (!disposed) {
            setRendered({ option, themeMode });
          }
        }, CHART_TRANSITION_MS);
      })
      .catch(() => {
        if (!disposed) {
          setRendered({ option, themeMode });
        }
      });

    const handleClick = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail || typeof detail !== "object") {
        return;
      }

      const payload = detail as { type?: string; target?: string; data?: unknown };
      if (payload.type !== "click") {
        return;
      }

      const { data } = payload;
      if (option.chart === "scatter" && payload.target === "scatterPoint" && data && typeof data === "object") {
        const datum = findScatterPointDatum(option.data, data);
        if (datum) {
          onPointClickRef.current?.({ ...payload, data: { ...data, datum } });
          return;
        }
      }

      onPointClickRef.current?.(payload);
    };

    const handleTooltipShow = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail || typeof detail !== "object") {
        return;
      }
      onPointHoverRef.current?.(detail);
    };

    const handleTooltipHide = () => {
      onPointHoverRef.current?.(null);
    };

    wrapper.addEventListener("mc-click", handleClick);
    wrapper.addEventListener("mc-tooltip-show", handleTooltipShow);
    wrapper.addEventListener("mc-tooltip-hide", handleTooltipHide);

    return () => {
      disposed = true;
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      resizeObserver?.disconnect();
      wrapper.removeEventListener("mc-click", handleClick);
      wrapper.removeEventListener("mc-tooltip-show", handleTooltipShow);
      wrapper.removeEventListener("mc-tooltip-hide", handleTooltipHide);
      container.replaceChildren();
    };
  }, [option, height, themeMode]);

  if (!option) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 py-8 text-center"
        style={{ minHeight: Math.min(height, 210) }}
      >
        <SleepingMouseIllustration size="md" />
        <p className="max-w-xs text-sm leading-6 text-[var(--sm-text-muted)]">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      style={{ height, width: "100%" }}
      aria-busy={isLoading}
    >
      <div
        ref={containerRef}
        style={{ height, width: "100%" }}
        className={isLoading ? "opacity-35 transition-opacity duration-150" : "opacity-100 transition-opacity duration-150"}
      />
      {isLoading ? <ChartLoadingOverlay chart={option.chart} /> : null}
    </div>
  );
}
