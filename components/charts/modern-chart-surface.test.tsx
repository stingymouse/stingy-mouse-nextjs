import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("modern-charts/bar", () => ({}));
vi.mock("modern-charts/line", () => ({}));
vi.mock("modern-charts/pie", () => ({}));
vi.mock("modern-charts/gauge", () => ({}));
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
  it("renders the empty state when no option is provided", () => {
    render(<ModernChartSurface option={null} emptyMessage="Nothing here yet." />);

    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
  });

  it("mounts the matching web component and assigns its config", async () => {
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
      data: [{ label: "Brand A", views: 12 }],
      xScale: { type: "linear", tickCount: 5 },
      labelOverflow: { strategy: "truncate", maxWidth: 110, enableTooltip: true },
      themeMode: "light",
    });
  });

  it("renders one gauge element per datum", async () => {
    render(
      <ModernChartSurface
        option={{
          chart: "gauge",
          min: 0,
          max: 5,
          data: [
            { value: 4.2, label: "Item" },
            { value: 3.1, label: "Brand" },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(document.getElementsByTagName("mc-gauge-chart")).toHaveLength(2);
    });

    const configs = readChartConfigs("mc-gauge-chart");
    expect(configs[0]).toMatchObject({ min: 0, max: 5, value: 4.2, label: "Item" });
    expect(configs[1]).toMatchObject({ min: 0, max: 5, value: 3.1, label: "Brand" });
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

  it("mounts line and radar web components with their configs", async () => {
    const { unmount: unmountLine } = render(
      <ModernChartSurface
        option={{
          chart: "line",
          enableArea: true,
          yTitle: "CPI",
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
      yTitle: "CPI",
      enablePoints: true,
      xScale: { type: "time", tickCount: 5 },
      yScale: { type: "linear", tickCount: 5 },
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

  it("rebuilds charts with the new theme mode when the theme changes", async () => {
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
      enableArcLinkLabels: false,
      enableArcLabels: true,
      minArcAngleForLabel: 32,
      legend: { enabled: true, position: "bottom", wrap: true },
    });

    fireEvent.click(screen.getByRole("button", { name: "Go Dark" }));

    await waitFor(() => {
      const configs = readChartConfigs("mc-pie-chart");
      expect(configs.length).toBeGreaterThan(0);
      expect(configs[configs.length - 1]).toMatchObject({ themeMode: "dark" });
    });
  });

  it("hides dense line points and rotates categorical line labels to prevent overlap", async () => {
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
      enablePoints: false,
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
      enablePoints: true,
      xScale: { type: "point", tickCount: 5 },
      labelOverflow: { strategy: "both", maxRotation: -35, enableTooltip: true },
    });
  });
});