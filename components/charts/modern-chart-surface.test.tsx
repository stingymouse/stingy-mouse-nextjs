import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("modern-charts/bar", () => ({}));
vi.mock("modern-charts/line", () => ({}));
vi.mock("modern-charts/pie", () => ({}));
vi.mock("modern-charts/gauge", () => ({}));
vi.mock("modern-charts/scatter", () => ({}));
vi.mock("modern-charts/radar", () => ({}));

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
});