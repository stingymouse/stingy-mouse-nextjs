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

  const textColor = "#d7ecee";
  const mutedColor = "#8fb0b6";
  const gridLineColor = "rgba(114, 218, 218, 0.14)";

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
          next.itemStyle = { ...style, borderColor: "#0e2025" };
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
            backgroundColor: "#132a30",
            borderColor: "#1f3d44",
            textStyle: { color: "#e6f4f4" },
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
    setup().then((cleanup) => {
      cleanupResize = cleanup;
    });

    return () => {
      disposed = true;
      cleanupResize?.();
      chart?.dispose();
    };
  }, [isDark, onPointClick, option]);

  if (!option) {
    return (
      <div
        className="flex items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-6 text-center text-sm leading-6 text-[var(--sm-text-muted)]"
        style={{ height }}
      >
        {emptyMessage}
      </div>
    );
  }

  return <div ref={containerRef} style={{ height, width: "100%" }} />;
}
