import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
  extractChartPointEntity,
} from "./analytics-primitives";

describe("extractChartPointEntity", () => {
  it("extracts nested entity records from direct and modern-charts click payloads", () => {
    const entity = { pkey: "news-1", title: "Sample" };
    expect(extractChartPointEntity({ data: { entity } })).toEqual(entity);
    expect(
      extractChartPointEntity({
        type: "click",
        target: "pieSlice",
        category: "item",
        data: {
          id: "brand-1",
          label: "Apple",
          value: 42,
          datum: { id: "brand-1", label: "Apple", value: 42, entity },
        },
      }),
    ).toEqual(entity);
    expect(
      extractChartPointEntity({
        type: "click",
        target: "label",
        category: "label",
        data: {
          id: "brand-1",
          labelType: "arc-link",
          datum: { id: "brand-1", entity },
        },
      }),
    ).toEqual(entity);
    expect(
      extractChartPointEntity({
        data: { raw: { entity } },
      }),
    ).toEqual(entity);
    expect(
      extractChartPointEntity({
        type: "click",
        target: "lineSlice",
        category: "item",
        data: {
          x: "Jun 2, 2026",
          index: 1,
          points: [
            {
              seriesId: "effective-price",
              x: "Jun 2, 2026",
              y: 85,
              datum: { x: "Jun 2, 2026", y: 85, entity },
            },
          ],
        },
      }),
    ).toEqual(entity);
    expect(
      extractChartPointEntity({
        title: "Jun 2, 2026",
        items: [
          {
            id: "effective-price",
            datum: { x: "2026-06-02T00:00:00.000Z", y: 85, entity },
          },
        ],
      }),
    ).toEqual(entity);
    expect(
      extractChartPointEntity({
        datum: {
          x: "2026-06-02T00:00:00.000Z",
          points: [{ x: "2026-06-02T00:00:00.000Z", y: 85, entity }],
        },
      }),
    ).toEqual(entity);
  });

  it("returns null for malformed or missing payloads", () => {
    expect(extractChartPointEntity(null)).toBeNull();
    expect(extractChartPointEntity(undefined)).toBeNull();
    expect(extractChartPointEntity({})).toBeNull();
    expect(extractChartPointEntity({ data: null })).toBeNull();
    expect(extractChartPointEntity({ data: {} })).toBeNull();
    expect(extractChartPointEntity({ data: { entity: "not-an-object" } })).toBeNull();
    expect(extractChartPointEntity({ data: { datum: null } })).toBeNull();
    expect(extractChartPointEntity({ data: { datum: { entity: "bad" } } })).toBeNull();
  });
});

describe("analytics-primitives", () => {
  it("renders AnalyticsSectionHeader with optional eyebrow, description, and action", () => {
    const { rerender } = render(
      <AnalyticsSectionHeader
        eyebrow="Overview"
        title="Pricing Insights"
        description="Compare price movements."
        action={<a href="https://example.com/brand">Apple</a>}
      />,
    );

    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pricing Insights" })).toBeInTheDocument();
    expect(screen.getByText("Compare price movements.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Apple" })).toBeInTheDocument();

    rerender(<AnalyticsSectionHeader title="Minimal Header" />);
    expect(screen.getByRole("heading", { name: "Minimal Header" })).toBeInTheDocument();
  });

  it("renders AnalyticsKpiCard with accent tones and optional detail", () => {
    const { rerender } = render(
      <AnalyticsKpiCard label="Average Price" value="$199" detail="12 updates" accent="emerald" />,
    );

    expect(screen.getByText("Average Price")).toBeInTheDocument();
    expect(screen.getByText("$199")).toBeInTheDocument();
    expect(screen.getByText("12 updates")).toBeInTheDocument();

    rerender(<AnalyticsKpiCard label="Views" value="420" />);
    expect(screen.getByText("Views")).toBeInTheDocument();
    expect(screen.getByText("420")).toBeInTheDocument();
  });

  it("renders AnalyticsChartCard with and without header/controls", () => {
    const { rerender } = render(
      <AnalyticsChartCard
        eyebrow="Trend"
        title="History"
        description="Daily readings"
        controls={<button type="button">Toggle</button>}
      >
        <div>Chart body</div>
      </AnalyticsChartCard>,
    );

    expect(screen.getByText("Trend")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "History" })).toBeInTheDocument();
    expect(screen.getByText("Daily readings")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Toggle" })).toBeInTheDocument();
    expect(screen.getByText("Chart body")).toBeInTheDocument();

    rerender(
      <AnalyticsChartCard>
        <div>Body only</div>
      </AnalyticsChartCard>,
    );
    expect(screen.getByText("Body only")).toBeInTheDocument();
  });
});
