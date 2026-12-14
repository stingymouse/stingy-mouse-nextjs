"use client";

import { useEffect, useRef } from "react";

import { useTheme } from "@/components/providers/theme-provider";

type EChartsSurfaceProps = {
  option: Record<string, unknown> | null;
  height?: number;
  emptyMessage?: string;
  onPointClick?: (params: unknown) => void;
};

function applyThemeToOption(
  option: Record<string, unknown>,
  isDark: boolean,
): Record<string, unknown> {
  if (!isDark) {
    return option;
  }

  const textColor = "#dff3f4";
  const mutedColor = "#8eb1b7";
  const gridLineColor = "rgba(92, 217, 212, 0.14)";

  const patchAxis = (axis: unknown): unknown => {
    if (Array.isArray(axis)) {
      return axis.map(patchAxis);
    }
    if (!axis || typeof axis !== "object") {
      return axis;
    }
    const record = axis as Record<string, unknown>;
    return {
      ...record,
      axisLabel:
        record.axisLabel && typeof record.axisLabel === "object"
          ? { ...(record.axisLabel as Record<string, unknown>), color: mutedColor }
          : { color: mutedColor },
      axisLine: { lineStyle: { color: gridLineColor } },
      splitLine: { lineStyle: { color: gridLineColor } },
    };
  };

  const patchSeries = (series: unknown): unknown => {
    if (!Array.isArray(series)) {
      return series;
    }
    return series.map((entry) => {
      if (!entry || typeof entry !== "object") {
        return entry;
      }
      const record = entry as Record<string, unknown>;
      const next: Record<string, unknown> = { ...record };
      if (record.label && typeof record.label === "object") {
        next.label = {
          ...(record.label as Record<string, unknown>),
          color: textColor,
        };
      }
      if (record.itemStyle && typeof record.itemStyle === "object") {
        const style = record.itemStyle as Record<string, unknown>;
        if (style.borderColor === "#ffffff" || style.borderColor === "#fff") {
          next.itemStyle = { ...style, borderColor: "#0c1c21" };
        }
      }
      return next;
    });
  };

  return {
    ...option,
    backgroundColor: "transparent",
    textStyle: { color: textColor },
    tooltip:
      option.tooltip && typeof option.tooltip === "object"
        ? {
            backgroundColor: "#11262c",
            borderColor: "#1d3c44",
            textStyle: { color: "#eaf6f6" },
            ...(option.tooltip as Record<string, unknown>),
          }
        : option.tooltip,
    legend:
      option.legend && typeof option.legend === "object"
        ? {
            ...(option.legend as Record<string, unknown>),
            textStyle: { color: mutedColor },
          }
        : option.legend,
    xAxis: patchAxis(option.xAxis),
    yAxis: patchAxis(option.yAxis),
    series: patchSeries(option.series),
  };
}

export function EChartsSurface({
  option,
  height = 320,
  emptyMessage = "No chart data is available yet.",
  onPointClick,
}: EChartsSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isDark } = useTheme();

  useEffect(() => {
    let disposed = false;
    let echartsModule: typeof import("echarts") | null = null;
    let chart: {
      dispose: () => void;
      resize: () => void;
      setOption: (value: Record<string, unknown>, notMerge?: boolean) => void;
      off: (eventName: string) => void;
      on: (eventName: string, handler: (params: unknown) => void) => void;
    } | null = null;

    async function setup() {
      const container = containerRef.current;
      if (!container || !option) {
        return;
      }

      const themedOption = applyThemeToOption(option, isDark);

      async function ensureChart() {
        const currentContainer = containerRef.current;
        if (!currentContainer || !option) {
          return;
        }

        if (currentContainer.clientWidth === 0 || currentContainer.clientHeight === 0) {
          return;
        }

        echartsModule ??= await import("echarts");
        if (disposed || !containerRef.current) {
          return;
        }

        chart =
          echartsModule.getInstanceByDom(currentContainer) ??
          echartsModule.init(currentContainer);
        chart.setOption(themedOption, true);
        chart.off("click");

        if (onPointClick) {
          chart.on("click", onPointClick);
        }

        chart.resize();
      }

      const handleResize = () => {
        if (chart) {
          chart.resize();
          return;
        }

        void ensureChart();
      };
      const resizeObserver =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(() => {
              if (chart) {
                chart.resize();
                return;
              }

              void ensureChart();
            });

      resizeObserver?.observe(container);
      void ensureChart();
      window.requestAnimationFrame(() => {
        if (chart) {
          chart.resize();
          return;
        }

        void ensureChart();
      });

      window.addEventListener("resize", handleResize);

      return () => {
        resizeObserver?.disconnect();
        window.removeEventListener("resize", handleResize);
      };
    }

    let cleanupResize: (() => void) | undefined;
    void setup()
      .then((cleanup) => {
        cleanupResize = cleanup;
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      cleanupResize?.();
      chart?.dispose();
    };
  }, [isDark, onPointClick, option]);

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
