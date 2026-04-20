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
    let chart: {
      dispose: () => void;
      resize: () => void;
      setOption: (value: Record<string, unknown>, notMerge?: boolean) => void;
      off: (eventName: string) => void;
      on: (eventName: string, handler: (params: unknown) => void) => void;
    } | null = null;

    async function setup() {
      if (!containerRef.current || !option) {
        return;
      }

      const echarts = await import("echarts");
      if (disposed || !containerRef.current) {
        return;
      }

      chart =
        echarts.getInstanceByDom(containerRef.current) ??
        echarts.init(containerRef.current);
      chart.setOption(option, true);
      chart.off("click");

      if (onPointClick) {
        chart.on("click", onPointClick);
      }

      const handleResize = () => {
        chart?.resize();
      };

      window.addEventListener("resize", handleResize);

      return () => {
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
