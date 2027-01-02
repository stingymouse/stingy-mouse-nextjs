import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { LabelDescriptor, LegendItem, ScatterSeries } from "modern-charts/scatter";
import { describe, expect, it, vi } from "vitest";

vi.mock("modern-charts/bar", () => ({}));
vi.mock("modern-charts/line", () => ({}));
vi.mock("modern-charts/pie", () => ({}));
vi.mock("modern-charts/gauge", () => ({}));
vi.mock("modern-charts/radial-bar", () => ({}));
vi.mock("modern-charts/scatter", () => ({}));
vi.mock("modern-charts/radar", () => ({}));

import {
  ThemeProvider,
  useTheme,
} from "@/components/providers/theme-provider";
import { ModernChartSurface } from "./modern-chart-surface";

function readChartConfigs(tagName: string) {
  return Array.from(document.getElementsByTagName(tagName)).map(
    (element) => (element as HTMLElement & { config?: unknown }).config,
  );
}

describe("ModernChartSurface", () => {
  it("renders the empty state with the sleeping mouse illustration when no option is provided", () => {
    const { container } = render(
      <ModernChartSurface option={null} emptyMessage="Nothing here yet." />,
    );

    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", "/assets/theme-mouse/404.svg");
  });

  it("shows a loading overlay while mounting and clears it after settling", async () => {
    render(
      <ModernChartSurface
        option={{
          chart: "pie",
          data: [{ id: "a", value: 10 }],
        }}
      />,
    );

    expect(screen.getByTestId("modern-chart-loading")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByTestId("modern-chart-loading"),
      ).not.toBeInTheDocument();
    });
  });

  it("mounts the matching bar web component with axis-scoped overflow and no data labels", async () => {
    render(
      <ModernChartSurface
        option={{
          chart: "bar",
          indexBy: "label",
          keys: ["views"],
          layout: "horizontal",
          data: [{ label: "Brand A", views: 12 }],
        }}
        height={280}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-bar-chart")).toHaveLength(1);
    });

    const [config] = readChartConfigs("mc-bar-chart");
    expect(config).toMatchObject({
      indexBy: "label",
      keys: ["views"],
      layout: "horizontal",
      autoSize: false,
      height: 280,
      margin: {
        top: 16,
        right: 20,
        bottom: 32,
        left: 78,
      },
      data: [{ label: "Brand A", views: 12 }],
      xScale: { type: "linear", tickCount: 5 },
      enableLabels: false,
      labels: [
        {
          target: "axis-tick",
          overflow: { strategy: "truncate", maxWidth: 64, enableTooltip: true },
        },
      ],
      themeMode: "light",
    });
  });

  it("resizes manually-sized horizontal bar charts via ResizeObserver", async () => {
    const observerRef: { current: ResizeObserverCallback | null } = {
      current: null,
    };
    const disconnect = vi.fn();
    const observe = vi.fn();

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        observerRef.current = cb;
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);

    try {
      const { unmount } = render(
        <ModernChartSurface
          option={{
            chart: "bar",
            indexBy: "currency",
            keys: ["change"],
            layout: "horizontal",
            xTitle: "90-Day Change %",
            data: [
              { currency: "USD/EUR", change: -1.4 },
              { currency: "USD/JPY", change: 2.1 },
            ],
          }}
          height={250}
        />,
      );

      await waitFor(() => {
        expect(document.getElementsByTagName("mc-bar-chart")).toHaveLength(1);
      });

      expect(observe).toHaveBeenCalledTimes(1);
      expect(readChartConfigs("mc-bar-chart")[0]).toMatchObject({
        autoSize: false,
        height: 250,
        margin: { top: 16, right: 20, bottom: 48, left: 78 },
      });

      observerRef.current?.(
        [{ contentRect: { width: 512 } } as ResizeObserverEntry],
        {} as ResizeObserver,
      );

      expect(readChartConfigs("mc-bar-chart")[0]).toMatchObject({
        width: 512,
        height: 250,
      });

      unmount();
      expect(disconnect).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("renders one gauge element per datum", async () => {
    render(
      <ModernChartSurface
        option={{
          chart: "gauge",
          min: 0,
          max: 5,
          title: "Rating comparison",
          data: [
            { value: 4.2, label: "Item", unit: "stars" },
            { value: 3.1, min: 1, max: 10, label: "Brand" },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-gauge-chart")).toHaveLength(2);
    });

    const configs = readChartConfigs("mc-gauge-chart");
    expect(configs[0]).toMatchObject({
      data: { min: 0, max: 5, value: 4.2, label: "Item", unit: "stars" },
      title: "Rating comparison",
    });
    expect(configs[1]).toMatchObject({
      data: { min: 1, max: 10, value: 3.1, label: "Brand" },
      title: "Rating comparison",
    });
  });

  it("forwards scatter markers and titles into the config", async () => {
    render(
      <ModernChartSurface
        option={{
          chart: "scatter",
          title: "Pricing",
          xTitle: "Days",
          yTitle: "$",
          markers: [{ id: "average", type: "line", axis: "y", value: 10 }],
          data: [{ id: "History", data: [{ x: 1, y: 10 }] }],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-scatter-chart")).toHaveLength(1);
    });

    const [config] = readChartConfigs("mc-scatter-chart");
    expect(config).toMatchObject({
      title: "Pricing",
      xTitle: "Days",
      yTitle: "$",
      markers: [{ id: "average", type: "line", axis: "y", value: 10 }],
    });
  });

  it("plots Signal Read on a clockwise 270-degree scale from zero to five", async () => {
    const data = [
      { id: "Item rating", data: [{ x: "Item rating", y: 4.5 }] },
      { id: "Site rating", data: [{ x: "Site rating", y: 0 }] },
    ];
    render(
      <ModernChartSurface
        option={{ chart: "radial-bar", minValue: 0, maxValue: 5, startAngle: 0, endAngle: 270, data }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-radial-bar-chart")).toHaveLength(1);
    });

    const [config] = readChartConfigs("mc-radial-bar-chart") as [{
      labels: [{ target: string; formatter: (text: string, descriptor: LabelDescriptor) => string }];
    }];
    expect(config).toMatchObject({
      data: [
        { id: "Item rating", data: [{ x: "Item rating", y: 4.5 }] },
        { id: "Site rating", data: [{ x: "Site rating", y: Number.EPSILON }] },
      ],
      maxValue: 5,
      startAngle: 0,
      endAngle: 270,
      enableTracks: true,
      isInteractive: false,
      tooltip: false,
      legend: { enabled: false },
    });

    const [axisLabel] = config.labels;
    const formatTick = (datum?: unknown) => axisLabel.formatter("rating", {
      type: "axis-tick",
      text: "rating",
      x: 0,
      y: 0,
      datum,
    });
    expect(axisLabel.target).toBe("axis-tick");
    expect([0, 1, 2, 3, 4, 5].map((value) => formatTick({ value }))).toEqual(["0", "1", "2", "3", "4", "5"]);
    expect(formatTick()).toBe("rating");
  });

  it("formats pricing axes and matches legend swatches to the scatter symbols", async () => {
    const timestamp = Date.UTC(2026, 0, 15);
    const formatX = (value: number) => new Date(value).toISOString().slice(0, 10);
    const formatY = (value: number) => `$${value}`;

    render(
      <ModernChartSurface
        option={{
          chart: "scatter",
          data: [
            { id: "Other", data: [{ x: timestamp, y: 300 }] },
            { id: "Price prediction", symbol: "diamond", data: [{ x: timestamp, y: 350 }] },
            { id: "Store", symbol: "circle", data: [{ x: timestamp, y: 310 }] },
          ],
          xScale: { min: timestamp, nice: false },
          formatXTick: formatX,
          formatYTick: formatY,
          xCrosshair: { formatX, formatY },
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-scatter-chart")).toHaveLength(1);
    });

    const [config] = readChartConfigs("mc-scatter-chart") as [{
      data: ScatterSeries[];
      labels: [{ formatter: (text: string, descriptor: LabelDescriptor) => string }];
      layerExtensions: {
        legends: (context: { data: ScatterSeries[]; items: { item: LegendItem; mark: SVGElement }[] }) => void;
        nodes: unknown;
      };
    }];
    expect(config).toMatchObject({ xScale: { min: timestamp, nice: false }, tooltip: false });
    expect(config.layerExtensions.nodes).toBeTypeOf("function");

    const formatTick = (datum: unknown) => config.labels[0].formatter("Original label", {
      type: "axis-tick",
      text: "Original label",
      x: 0,
      y: 0,
      datum,
    });
    expect(formatTick({ axis: "x", value: timestamp })).toBe("2026-01-15");
    expect(formatTick({ axis: "y", value: 300 })).toBe("$300");
    expect(formatTick({ axis: "x", value: "unknown" })).toBe("Original label");
    expect(formatTick({ value: 300 })).toBe("Original label");

    const createLegendItem = (id: string, kind: LegendItem["kind"] = "series") => {
      const namespace = "http://www.w3.org/2000/svg";
      const mark = document.createElementNS(namespace, "g");
      const swatch = document.createElementNS(namespace, "rect");
      swatch.classList.add("mc-legend-swatch");
      swatch.setAttribute("width", "12");
      swatch.setAttribute("height", "8");
      mark.append(swatch);
      return { item: { id, label: id, kind, color: "#0284c7" }, mark, swatch };
    };
    const store = createLegendItem("Store");
    const prediction = createLegendItem("Price prediction");
    const marker = createLegendItem("Store", "marker");
    const other = createLegendItem("Other");
    const missingSwatch = createLegendItem("Store");
    missingSwatch.swatch.remove();
    config.layerExtensions.legends({
      data: config.data,
      items: [store, prediction, marker, other, missingSwatch],
    });

    expect(store.swatch).toHaveAttribute("rx", "4");
    expect(store.swatch).toHaveAttribute("ry", "4");
    expect(prediction.swatch.style.transform).toMatch(/^rotate\(45deg\)/);
    expect(marker.swatch).not.toHaveAttribute("rx");
    expect(other.swatch).not.toHaveAttribute("rx");
    expect(other.swatch.style.transform).toBe("");
  });

  it("mounts line and radar web components with axis-scoped overflow, hidden points, and markers", async () => {
    const { unmount: unmountLine } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          enableArea: true,
          hidePoints: true,
          yTitle: "CPI",
          yMin: 2.5,
          yMax: 4.0,
          markers: [{ id: "high", type: "point", x: "2026-02-01", y: 3.4, label: "3.4%" }],
          data: [
            {
              id: "CPI",
              data: [
                { x: "2026-01-01", y: 3.1 },
                { x: "2026-02-01", y: 3.4 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const [lineConfig] = readChartConfigs("mc-line-chart");
    expect(lineConfig).toMatchObject({
      enableArea: true,
      enablePointLabels: false,
      pointSize: 0,
      layers: ["grid", "axes", "areas", "lines", "markers", "slices", "legends"],
      yTitle: "CPI",
      xScale: { type: "time", tickCount: 5 },
      yScale: { type: "linear", tickCount: 5, min: 2.5, max: 4.0, nice: false },
      legend: { enabled: false, position: "bottom", wrap: true },
    });
    unmountLine();

    render(
      <ModernChartSurface
        option={{
          chart: "radar",
          title: "Keywords",
          indexBy: "metric",
          keys: ["count"],
          data: [{ metric: "Fast", count: 4 }],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-radar-chart")).toHaveLength(1);
    });

    const [radarConfig] = readChartConfigs("mc-radar-chart");
    expect(radarConfig).toMatchObject({
      title: "Keywords",
      indexBy: "metric",
      keys: ["count"],
    });
  });

  it("ignores mc-click events without a usable detail payload", async () => {
    const onPointClick = vi.fn();
    const { container } = render(
      <ModernChartSurface
        option={{ chart: "pie", data: [{ id: "a", value: 1 }] }}
        onPointClick={onPointClick}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-pie-chart")).toHaveLength(1);
    });

    const surface = container.firstElementChild as HTMLElement;
    surface.dispatchEvent(new CustomEvent("mc-click"));
    surface.dispatchEvent(
      new CustomEvent("mc-click", { detail: "not-an-object" }),
    );
    expect(onPointClick).not.toHaveBeenCalled();
  });

  it("calls onPointClick only for click events and cleans up on unmount", async () => {
    const onPointClick = vi.fn();
    const { container, unmount } = render(
      <ModernChartSurface
        option={{ chart: "pie", data: [{ id: "a", value: 1 }] }}
        onPointClick={onPointClick}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-pie-chart")).toHaveLength(1);
    });

    const surface = container.firstElementChild as HTMLElement;
    surface.dispatchEvent(
      new CustomEvent("mc-mouseover", {
        detail: { type: "mouseover", data: { id: "a" } },
      }),
    );
    expect(onPointClick).not.toHaveBeenCalled();

    surface.dispatchEvent(
      new CustomEvent("mc-click", {
        detail: { type: "click", data: { id: "a", entity: { pkey: "e1" } } },
      }),
    );
    expect(onPointClick).toHaveBeenCalledWith({
      type: "click",
      data: { id: "a", entity: { pkey: "e1" } },
    });

    unmount();
    expect(document.getElementsByTagName("mc-pie-chart")).toHaveLength(0);
  });

  it("restores the exact scatter datum on point clicks", async () => {
    const onPointClick = vi.fn();
    const first = { x: 1, y: 250, entity: { pkey: "first-news" } };
    const second = { x: 1, y: 250, entity: { pkey: "second-news" } };
    const prediction = { x: 1, y: 245 };
    const { container } = render(
      <ModernChartSurface
        option={{
          chart: "scatter",
          data: [
            { id: "Other store", data: [{ x: 0, y: 280 }] },
            { id: "Store", data: [first, second] },
            { id: "Price Prediction", data: [prediction] },
          ],
        }}
        onPointClick={onPointClick}
      />,
    );

    await waitFor(() => expect(container.querySelector("mc-scatter-chart")).toBeInTheDocument());
    const chart = container.querySelector("mc-scatter-chart");
    const click = (data: Record<string, unknown>) => {
      const detail = { type: "click", target: "scatterPoint", data };
      chart?.dispatchEvent(new CustomEvent("mc-click", { bubbles: true, detail }));
      return detail;
    };

    const recordedClick = click({ seriesId: "Store", index: 2, x: 1, y: 250 });
    expect(onPointClick).toHaveBeenLastCalledWith({
      ...recordedClick,
      data: { ...recordedClick.data, datum: second },
    });

    const predictionClick = click({ seriesId: "Price Prediction", index: 3, x: 1, y: 245 });
    expect(onPointClick).toHaveBeenLastCalledWith({
      ...predictionClick,
      data: { ...predictionClick.data, datum: prediction },
    });

    for (const invalidPoint of [
      { seriesId: "Other store", index: 2, x: 1, y: 250 },
      { seriesId: "Store", index: 2, x: 2, y: 250 },
      { seriesId: "Store", index: 2, x: 1, y: 260 },
      { seriesId: "Store", index: "2", x: 1, y: 250 },
      { seriesId: "Store", index: 1.5, x: 1, y: 250 },
      { seriesId: "Store", index: -1, x: 1, y: 250 },
      { seriesId: "Store", index: 4, x: 1, y: 250 },
    ]) {
      const invalidClick = click(invalidPoint);
      expect(onPointClick).toHaveBeenLastCalledWith(invalidClick);
    }
  });

  it("passes the dark theme mode from the app theme into chart configs", async () => {
    render(
      <ThemeProvider initialPreference="dark" initialResolved="dark">
        <ModernChartSurface
          option={{
            chart: "bar",
            indexBy: "label",
            keys: ["views"],
            data: [{ label: "Brand A", views: 12 }],
          }}
        />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-bar-chart")).toHaveLength(1);
    });

    const [config] = readChartConfigs("mc-bar-chart");
    expect(config).toMatchObject({ themeMode: "dark" });
  });

  it("configures pie charts with link labels, skip angle for small slices, and no legend by default", async () => {
    function ThemeToggleWrapper() {
      const { setTheme } = useTheme();
      return (
        <>
          <button type="button" onClick={() => setTheme("dark")}>
            Go Dark
          </button>
          <ModernChartSurface
            option={{ chart: "pie", data: [{ id: "a", value: 1 }] }}
          />
        </>
      );
    }

    render(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <ThemeToggleWrapper />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-pie-chart")).toHaveLength(1);
    });
    expect(readChartConfigs("mc-pie-chart")[0]).toMatchObject({
      themeMode: "light",
      enableArcLinkLabels: true,
      enableArcLabels: false,
      arcLinkLabelsSkipAngle: 12,
      labels: [
        {
          target: "arc-link",
          overflow: { strategy: "truncate", maxWidth: 88, enableTooltip: true },
        },
      ],
      legend: { enabled: false },
    });

    fireEvent.click(screen.getByRole("button", { name: "Go Dark" }));

    await waitFor(() => {
      const configs = readChartConfigs("mc-pie-chart");
      expect(configs.length).toBeGreaterThan(0);
      expect(configs[configs.length - 1]).toMatchObject({ themeMode: "dark" });
    });
  });

  it("hides dense line points automatically and rotates categorical axis labels without enabling point labels", async () => {
    const densePoints = Array.from({ length: 24 }, (_, idx) => ({
      x: `2026-01-${String(idx + 1).padStart(2, "0")}`,
      y: idx + 1,
    }));

    const { unmount } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          data: [
            { id: "EUR", data: densePoints },
            { id: "JPY", data: densePoints },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });
    expect(readChartConfigs("mc-line-chart")[0]).toMatchObject({
      enablePointLabels: false,
      pointSize: 0,
      xScale: { type: "time", tickCount: 5 },
      legend: { enabled: true, position: "bottom", wrap: true },
    });
    unmount();

    render(
      <ModernChartSurface
        option={{
          chart: "line",
          data: [
            {
              id: "Categories",
              data: [
                { x: "Groceries", y: 2.1 },
                { x: "Electronics", y: -1.4 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });
    expect(readChartConfigs("mc-line-chart")[0]).toMatchObject({
      enablePointLabels: false,
      pointSize: 6,
      xScale: { type: "point", tickCount: 5 },
      labels: [
        {
          target: "axis-tick",
          overflow: { strategy: "both", maxRotation: -35, enableTooltip: true },
        },
      ],
    });
  });

  it("includes the year in x-axis tick labels for multi-year time series while leaving y-axis and short spans untouched", async () => {
    const { unmount } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          data: [
            {
              id: "Eggs",
              data: [
                { x: "2023-06-01", y: 2.2 },
                { x: "2024-06-01", y: 2.8 },
                { x: "2026-06-01", y: 3.5 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const multiYearConfig = readChartConfigs("mc-line-chart")[0] as {
      labels: Array<{
        target: string;
        formatter?: (
          text: string,
          descriptor?: { datum?: { axis?: string; value?: unknown } },
        ) => string;
      }>;
    };
    const formatter = multiYearConfig.labels[0]?.formatter;
    expect(formatter).toBeTypeOf("function");

    const formattedX = formatter?.("Jan 01", {
      datum: { axis: "x", value: new Date(2024, 0, 1) },
    });
    expect(formattedX).toContain("2024");
    expect(
      formatter?.("$3.50", { datum: { axis: "y", value: 3.5 } }),
    ).toBe("$3.50");
    expect(
      formatter?.("fallback", { datum: { axis: "x", value: "not-a-date" } }),
    ).toBe("fallback");

    unmount();

    render(
      <ModernChartSurface
        option={{
          chart: "line",
          data: [
            {
              id: "FX",
              data: [
                { x: "2026-01-01", y: 0.91 },
                { x: "2026-03-15", y: 0.93 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const shortSpanConfig = readChartConfigs("mc-line-chart")[0] as {
      labels: Array<{ formatter?: unknown }>;
    };
    expect(shortSpanConfig.labels[0]?.formatter).toBeUndefined();
  });

  it("formats line y-axis tick labels with formatYTick alongside multi-year x-axis formatting", async () => {
    const { unmount } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          formatYTick: (value) => `$${value.toFixed(2)}`,
          data: [
            {
              id: "Eggs",
              data: [
                { x: "2023-06-01", y: 2.2 },
                { x: "2026-06-01", y: 3.5 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const multiYearConfig = readChartConfigs("mc-line-chart")[0] as {
      labels: Array<{
        formatter?: (
          text: string,
          descriptor?: { datum?: { axis?: string; value?: unknown } },
        ) => string;
      }>;
    };
    const multiFormatter = multiYearConfig.labels[0]?.formatter;
    expect(multiFormatter).toBeTypeOf("function");
    expect(
      multiFormatter?.("3.5", { datum: { axis: "y", value: 3.5 } }),
    ).toBe("$3.50");
    expect(
      multiFormatter?.("Jan 01", {
        datum: { axis: "x", value: new Date(2024, 0, 1) },
      }),
    ).toContain("2024");
    expect(
      multiFormatter?.("bad", { datum: { axis: "y", value: "not-a-number" } }),
    ).toBe("bad");

    unmount();

    render(
      <ModernChartSurface
        option={{
          chart: "line",
          formatYTick: (value) => `$${value.toFixed(3)}`,
          data: [
            {
              id: "Electricity",
              data: [
                { x: "2026-01-01", y: 0.186 },
                { x: "2026-03-01", y: 0.194 },
              ],
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const shortConfig = readChartConfigs("mc-line-chart")[0] as {
      labels: Array<{
        formatter?: (
          text: string,
          descriptor?: { datum?: { axis?: string; value?: unknown } },
        ) => string;
      }>;
    };
    const shortFormatter = shortConfig.labels[0]?.formatter;
    expect(shortFormatter).toBeTypeOf("function");
    expect(
      shortFormatter?.("0.194", { datum: { axis: "y", value: 0.194 } }),
    ).toBe("$0.194");
    expect(
      shortFormatter?.("Jan 01", {
        datum: { axis: "x", value: new Date(2026, 0, 1) },
      }),
    ).toBe("Jan 01");
  });

  it("passes line tooltipFormatter and forwards mc-tooltip-show/hide to onPointHover", async () => {
    const tooltipFormatter = vi.fn(() => "<div>Deal</div>");
    const onPointHover = vi.fn();

    const { container } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          tooltipFormatter,
          data: [
            {
              id: "effective-price",
              data: [{ x: "2026-06-02T00:00:00.000Z", y: 85 }],
            },
          ],
        }}
        onPointHover={onPointHover}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-line-chart")).toHaveLength(1);
    });

    const config = readChartConfigs("mc-line-chart")[0] as {
      tooltip?: { formatter?: unknown };
    };
    expect(config.tooltip?.formatter).toBe(tooltipFormatter);

    const surface = container.firstElementChild as HTMLElement;
    const payload = { items: [{ datum: { entity: { pkey: "news-1" } } }] };
    surface.dispatchEvent(
      new CustomEvent("mc-tooltip-show", { detail: payload }),
    );
    expect(onPointHover).toHaveBeenCalledWith(payload);

    surface.dispatchEvent(new CustomEvent("mc-tooltip-hide", { detail: {} }));
    expect(onPointHover).toHaveBeenLastCalledWith(null);
  });
});
