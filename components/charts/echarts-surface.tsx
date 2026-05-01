"use client";

import { useEffect, useRef } from "react";

type EChartsSurfaceProps = {
  option: Record<string, unknown> | null;
  height?: number;
  emptyMessage?: string;
  onPointClick?: (params: unknown) => void;
};

export function EChartsSurface({
  option,
  height = 320,
  emptyMessage = "No chart data is available yet.",
  onPointClick,
}: EChartsSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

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
        chart.setOption(option, true);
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
  }, [onPointClick, option]);

  if (!option) {
    return (
      <div
        className="flex items-center justify-center border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-6 text-center text-sm leading-6 text-slate-500"
        style={{ height }}
      >
        {emptyMessage}
      </div>
    );
  }

  return <div ref={containerRef} style={{ height, width: "100%" }} />;
}
