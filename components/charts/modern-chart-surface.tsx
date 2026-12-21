"use client";

import { useEffect, useRef } from "react";

import { useTheme } from "@/components/providers/theme-provider";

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
  data: Array<{ x: string | number | Date; y: number }>;
};

export type ModernChartLineOption = {
  chart: "line";
  data: ModernChartLineSeries[];
  enableArea?: boolean;
  enablePoints?: boolean;
  xTickCount?: number;
  yTickCount?: number;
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

export type ModernChartScatterSeries = {
  id: string;
  color?: string;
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
  markers?: Array<Record<string, unknown>>;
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
  | ModernChartScatterOption
  | ModernChartRadarOption;

type ModernChartSurfaceProps = {
  option: ModernChartOption | null;
  height?: number;
  emptyMessage?: string;
  onPointClick?: (params: unknown) => void;
};

const TAG_BY_CHART = {
  bar: "mc-bar-chart",
  line: "mc-line-chart",
  pie: "mc-pie-chart",
  gauge: "mc-gauge-chart",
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
  scatter: () => import("modern-charts/scatter"),
  radar: () => import("modern-charts/radar"),
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:$|[T\s])/;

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

function buildChartConfigs(option: ModernChartOption): Array<Record<string, unknown>> {
  switch (option.chart) {
    case "bar": {
      const isHorizontal = option.layout === "horizontal";
      const multiKey = (option.keys?.length ?? 1) > 1;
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
          ...(isHorizontal
            ? { xScale: { type: "linear", tickCount: 5 } }
            : { yScale: { type: "linear", tickCount: 5 } }),
          labelOverflow: {
            strategy: "truncate",
            maxWidth: 110,
            enableTooltip: true,
          },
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
      const maxPoints = getMaxLineSeriesPoints(option.data);
      const showPoints =
        option.enablePoints !== undefined ? option.enablePoints : maxPoints <= 18;
      return [
        {
          data: option.data,
          ...(option.enableArea ? { enableArea: true } : {}),
          enablePoints: showPoints,
          ...(showPoints ? { pointSize: 5 } : {}),
          ...(option.xTitle ? { xTitle: option.xTitle } : {}),
          ...(option.yTitle ? { yTitle: option.yTitle } : {}),
          ...(option.title ? { title: option.title } : {}),
          xScale: isTime
            ? { type: "time", tickCount: option.xTickCount ?? 5 }
            : { type: "point", tickCount: option.xTickCount ?? 5 },
          yScale: { type: "linear", tickCount: option.yTickCount ?? 5 },
          labelOverflow: isTime
            ? { strategy: "truncate", maxWidth: 96, enableTooltip: true }
            : {
                strategy: "both",
                maxRotation: -35,
                maxWidth: 84,
                enableTooltip: true,
              },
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
    case "pie":
      return [
        {
          data: option.data,
          ...(typeof option.innerRadius === "number"
            ? { innerRadius: option.innerRadius }
            : {}),
          ...(option.title ? { title: option.title } : {}),
          enableArcLinkLabels: option.enableArcLinkLabels ?? false,
          enableArcLabels: option.enableArcLabels ?? true,
          minArcAngleForLabel: 32,
          labelOverflow: {
            strategy: "truncate",
            maxWidth: 110,
            enableTooltip: true,
          },
          legend: {
            enabled: true,
            position: "bottom",
            wrap: true,
            maxItemWidth: 130,
            itemGap: 12,
            rowGap: 6,
          },
        },
      ];
    case "gauge":
      return option.data.map((datum) => ({
        ...(typeof option.min === "number" ? { min: option.min } : {}),
        ...(typeof option.max === "number" ? { max: option.max } : {}),
        ...(datum.min !== undefined ? { min: datum.min } : {}),
        ...(datum.max !== undefined ? { max: datum.max } : {}),
        value: datum.value,
        ...(datum.label ? { label: datum.label } : {}),
        ...(datum.unit ? { unit: datum.unit } : {}),
        ...(option.title ? { title: option.title } : {}),
      }));
    case "scatter":
      return [
        {
          data: option.data,
          ...(option.markers?.length ? { markers: option.markers } : {}),
          ...(option.xTitle ? { xTitle: option.xTitle } : {}),
          ...(option.yTitle ? { yTitle: option.yTitle } : {}),
          ...(option.title ? { title: option.title } : {}),
          xScale: { type: "linear", tickCount: 5 },
          yScale: { type: "linear", tickCount: 5 },
          labelOverflow: {
            strategy: "truncate",
            maxWidth: 96,
            enableTooltip: true,
          },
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
    case "radar":
      return [
        {
          data: option.data,
          indexBy: option.indexBy,
          ...(option.keys ? { keys: option.keys } : {}),
          ...(option.title ? { title: option.title } : {}),
          labelOverflow: {
            strategy: "truncate",
            maxWidth: 96,
            enableTooltip: true,
          },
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

export function ModernChartSurface({
  option,
  height = 320,
  emptyMessage = "No chart data is available yet.",
  onPointClick,
}: ModernChartSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onPointClickRef = useRef(onPointClick);
  const { isDark } = useTheme();
  // modern-charts resolves its theme from config.themeMode / the theme-mode
  // attribute and defaults to "light", so without this every chart keeps a
  // white surface in dark mode. Mirror the app's resolved theme instead.
  const themeMode = isDark ? "dark" : "light";

  useEffect(() => {
    onPointClickRef.current = onPointClick;
  }, [onPointClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !option) {
      return;
    }

    let disposed = false;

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

        for (const config of buildChartConfigs(option)) {
          const element = document.createElement(TAG_BY_CHART[option.chart]);
          element.style.display = "block";
          element.style.flex = "1 1 0";
          element.style.minWidth = "0";
          element.style.height = "100%";
          (element as HTMLElement & { config?: unknown }).config = {
            ...config,
            themeMode,
          };
          row.appendChild(element);
        }

        target.appendChild(row);
      })
      .catch(() => undefined);

    const handleClick = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail || typeof detail !== "object") {
        return;
      }

      const payload = detail as { type?: string; data?: unknown };
      if (payload.type !== "click") {
        return;
      }

      onPointClickRef.current?.(payload);
    };

    container.addEventListener("mc-click", handleClick);

    return () => {
      disposed = true;
      container.removeEventListener("mc-click", handleClick);
      container.replaceChildren();
    };
  }, [option, height, themeMode]);

  if (!option) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 py-8 text-center"
        style={{ minHeight: Math.min(height, 210) }}
      >
        <div
          aria-hidden="true"
          className="flex items-end gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5"
        >
          <span className="h-3.5 w-2 rounded-[2px] bg-[var(--sm-brand-200)] dark:bg-[var(--sm-brand-800)]" />
          <span className="h-6 w-2 rounded-[2px] bg-[var(--sm-brand-400)]" />
          <span className="h-4.5 w-2 rounded-[2px] bg-[var(--sm-brand-300)] dark:bg-[var(--sm-brand-700)]" />
          <span className="h-8 w-2 rounded-[2px] bg-[var(--sm-brand-500)]" />
          <span className="h-5 w-2 rounded-[2px] bg-[var(--sm-brand-300)] dark:bg-[var(--sm-brand-700)]" />
        </div>
        <p className="max-w-xs text-sm leading-6 text-[var(--sm-text-muted)]">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return <div ref={containerRef} style={{ height, width: "100%" }} />;
}
