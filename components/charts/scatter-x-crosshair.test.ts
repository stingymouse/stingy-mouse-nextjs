import { fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createScatterXCrosshair } from "./scatter-x-crosshair";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
type CrosshairContext = Parameters<ReturnType<typeof createScatterXCrosshair>>[0];

function createChart() {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  const rootGroup = document.createElementNS(SVG_NAMESPACE, "g");
  const layerGroup = document.createElementNS(SVG_NAMESPACE, "g");
  const mark = document.createElementNS(SVG_NAMESPACE, "circle");
  svg.append(rootGroup);
  rootGroup.append(layerGroup);
  layerGroup.append(mark);

  // jsdom does not compute SVG layout. Supply the plot's offset from the page.
  rootGroup.getScreenCTM = () => new DOMMatrix().translate(10, 20);

  const showTooltip = vi.fn();
  const hideTooltip = vi.fn();
  const context = {
    svg,
    rootGroup,
    layerGroup,
    innerWidth: 100,
    innerHeight: 100,
    isInteractive: true,
    theme: { mutedTextColor: "#667085" },
    xScale: (x: number) => x / 2 - 30,
    colorScale: () => "#0284c7",
    data: [
      {
        id: "Store A",
        color: "#0d9488",
        data: [
          { x: 100, y: 15 },
          { x: 100, y: 15 },
          { x: 200, y: 95 },
        ],
      },
      { id: "Store B", data: [{ x: 100, y: 35 }] },
    ],
    items: [{ item: { xValue: 100 }, mark, group: layerGroup }],
    showTooltip,
    hideTooltip,
  } as unknown as CrosshairContext;

  const renderCrosshair = createScatterXCrosshair({
    formatX: (value) => `Date ${value}`,
    formatY: (value) => `$${value.toFixed(2)}`,
  });
  const render = () => renderCrosshair(context);
  render();

  return { svg, layerGroup, mark, showTooltip, hideTooltip, render };
}

describe("scatter x crosshair", () => {
  it("snaps by x, groups prices for the date, and clears outside the plot", () => {
    const { svg, layerGroup, showTooltip, hideTooltip } = createChart();
    const line = layerGroup.querySelector("line");

    fireEvent.mouseMove(svg, { clientX: 32, clientY: 22 });
    fireEvent.mouseMove(svg, { clientX: 32, clientY: 110 });

    expect(line).toHaveAttribute("x1", "20");
    expect(line).toHaveAttribute("x2", "20");
    expect(line).toHaveAttribute("visibility", "visible");
    expect(showTooltip).toHaveBeenCalledTimes(1);
    expect(showTooltip).toHaveBeenLastCalledWith(
      {
        title: "Date 100",
        source: "pointer",
        items: [
          { label: "Store A", value: 15, formattedValue: "$15.00", color: "#0d9488" },
          { label: "Store B", value: 35, formattedValue: "$35.00", color: "#0284c7" },
        ],
      },
      32,
      22,
      { enabled: true, position: "follow" },
    );

    fireEvent.mouseMove(svg, { clientX: 82, clientY: 110 });
    expect(line).toHaveAttribute("x1", "70");
    expect(showTooltip.mock.lastCall?.[0]).toMatchObject({ title: "Date 200" });

    fireEvent.mouseMove(svg, { clientX: 82, clientY: 130 });
    expect(line).toHaveAttribute("visibility", "hidden");
    expect(hideTooltip).toHaveBeenCalledTimes(1);

    fireEvent.click(svg, { clientX: 32, clientY: 22 });
    expect(line).toHaveAttribute("visibility", "visible");
    expect(showTooltip.mock.lastCall?.[0]).toMatchObject({ title: "Date 100" });

    fireEvent.mouseLeave(svg);
    expect(line).toHaveAttribute("visibility", "hidden");
    expect(hideTooltip).toHaveBeenCalledTimes(2);
  });

  it("shows the focused mark's date and replaces the guide on rerender", () => {
    const { layerGroup, mark, showTooltip, hideTooltip, render } = createChart();
    const line = layerGroup.querySelector("line");

    fireEvent.focusIn(mark);
    expect(line).toHaveAttribute("visibility", "visible");
    expect(showTooltip.mock.lastCall?.[0]).toMatchObject({ title: "Date 100", source: "keyboard" });

    fireEvent.focusOut(mark);
    expect(line).toHaveAttribute("visibility", "hidden");
    expect(hideTooltip).toHaveBeenCalledTimes(1);

    render();
    expect(line?.parentNode).toBeNull();
    expect(layerGroup.querySelectorAll("line")).toHaveLength(1);

    fireEvent.focusIn(mark);
    expect(showTooltip).toHaveBeenCalledTimes(2);
    expect(layerGroup.querySelector("line")).toHaveAttribute("visibility", "visible");
  });
});
