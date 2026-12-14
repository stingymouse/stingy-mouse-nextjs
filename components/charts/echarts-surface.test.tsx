import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockChart, initMock, getInstanceByDomMock } = vi.hoisted(() => {
  const chart = {
    dispose: vi.fn(),
    resize: vi.fn(),
    setOption: vi.fn(),
    off: vi.fn(),
    on: vi.fn(),
  };
  return {
    mockChart: chart,
    initMock: vi.fn(() => chart),
    getInstanceByDomMock: vi.fn(() => null),
  };
});

vi.mock("echarts", () => ({
  init: initMock,
  getInstanceByDom: getInstanceByDomMock,
}));

import { ThemeProvider } from "@/components/providers/theme-provider";
import { EChartsSurface } from "./echarts-surface";

class MockResizeObserver {
  static latestCallback: ResizeObserverCallback | null = null;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor(callback: ResizeObserverCallback) {
    MockResizeObserver.latestCallback = callback;
  }
}

describe("EChartsSurface", () => {
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalClientWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientWidth",
  );
  const originalClientHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientHeight",
  );

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    MockResizeObserver.latestCallback = null;
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => 480,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => 320,
    });
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    if (originalClientWidth) {
      Object.defineProperty(HTMLElement.prototype, "clientWidth", originalClientWidth);
    }
    if (originalClientHeight) {
      Object.defineProperty(HTMLElement.prototype, "clientHeight", originalClientHeight);
    }
  });

  it("renders the empty state when option is null", () => {
    render(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <EChartsSurface option={null} emptyMessage="Nothing charted yet" height={260} />
      </ThemeProvider>,
    );

    expect(screen.getByText("Nothing charted yet")).toBeInTheDocument();
    expect(initMock).not.toHaveBeenCalled();
  });

  it("initializes ECharts in light mode, binds click handler, resizes, and disposes on unmount", async () => {
    const onPointClick = vi.fn();
    const option = {
      xAxis: { type: "category", data: ["A", "B"] },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: [10, 20] }],
    };

    const { unmount } = render(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <EChartsSurface option={option} onPointClick={onPointClick} />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(initMock).toHaveBeenCalledTimes(1);
    });
    expect(mockChart.setOption).toHaveBeenCalledWith(option, true);
    expect(mockChart.off).toHaveBeenCalledWith("click");
    expect(mockChart.on).toHaveBeenCalledWith("click", onPointClick);
    expect(mockChart.resize).toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event("resize"));
      MockResizeObserver.latestCallback?.([], {} as ResizeObserver);
    });
    expect(mockChart.resize.mock.calls.length).toBeGreaterThanOrEqual(2);

    unmount();
    expect(mockChart.dispose).toHaveBeenCalledTimes(1);
  });

  it("patches tooltip, legend, axes (single and array), and series styles in dark mode", async () => {
    const option = {
      tooltip: { trigger: "axis" },
      legend: { top: 0 },
      xAxis: [{ type: "time", axisLabel: { fontSize: 11 } }, null],
      yAxis: { type: "value" },
      series: [
        {
          type: "pie",
          label: { fontSize: 12 },
          itemStyle: { borderColor: "#ffffff", borderWidth: 2 },
        },
        null,
      ],
    };

    render(
      <ThemeProvider initialPreference="dark" initialResolved="dark">
        <EChartsSurface option={option} />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(mockChart.setOption).toHaveBeenCalledTimes(1);
    });

    const [patched] = mockChart.setOption.mock.calls[0] as [Record<string, unknown>, boolean];
    expect(patched.backgroundColor).toBe("transparent");
    expect((patched.tooltip as Record<string, unknown>).backgroundColor).toBe("#11262c");
    expect((patched.legend as { textStyle: { color: string } }).textStyle.color).toBe("#8eb1b7");
    const xAxis = patched.xAxis as Array<Record<string, unknown> | null>;
    expect((xAxis[0]?.axisLabel as { color: string }).color).toBe("#8eb1b7");
    expect(xAxis[1]).toBeNull();
    const series = patched.series as Array<Record<string, unknown> | null>;
    expect((series[0]?.itemStyle as { borderColor: string }).borderColor).toBe("#0c1c21");
    expect((series[0]?.label as { color: string }).color).toBe("#dff3f4");
    expect(series[1]).toBeNull();
  });

  it("defers chart creation while container dimensions are zero and retries on resize", async () => {
    let width = 0;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => width,
    });

    render(
      <ThemeProvider initialPreference="dark" initialResolved="dark">
        <EChartsSurface option={{ series: "not-an-array" }} />
      </ThemeProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(initMock).not.toHaveBeenCalled();

    width = 600;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });

    await waitFor(() => {
      expect(initMock).toHaveBeenCalledTimes(1);
    });
  });
});
