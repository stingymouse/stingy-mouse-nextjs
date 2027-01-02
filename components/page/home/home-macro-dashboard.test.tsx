import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { capturedCharts } = vi.hoisted(() => ({
  capturedCharts: [] as Array<{
    option: Record<string, unknown> | null;
    emptyMessage?: string;
  }>,
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
  }: {
    option: Record<string, unknown> | null;
    emptyMessage?: string;
  }) => {
    capturedCharts.push({ option, emptyMessage });
    return (
      <div data-testid="modern-chart-surface">
        {option ? `chart:${String(option.chart)}` : emptyMessage}
      </div>
    );
  },
}));

vi.mock("antd", () => ({
  Switch: ({
    checked,
    onChange,
    "aria-label": ariaLabel,
  }: {
    checked?: boolean;
    onChange?: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      checked={Boolean(checked)}
      onChange={(event) => onChange?.(event.target.checked)}
    />
  ),
}));

import type { HomeMacroSnapshot } from "@/lib/macro-data";
import { HomeMacroDashboard } from "./home-macro-dashboard";

const MACRO_COPY = {
  eyebrow: "Macro Context",
  title: "US Consumer Price Trends",
  description: "Track consumer inflation alongside live deal activity.",
  percent: "YoY %",
  value: "Index",
  blsSource: "BLS Data",
  noData: "Macro series are temporarily unavailable.",
  seriesFallback: "CPI Series",
};

function makeMonthlyPoints(base: number, nextYearValue: number) {
  return Array.from({ length: 14 }, (_, idx) => {
    const year = idx < 12 ? 2025 : 2026;
    const month = (idx % 12) + 1;
    return {
      date: `${year}-${String(month).padStart(2, "0")}-01`,
      label: `M${month} ${year}`,
      value: idx < 12 ? base : nextYearValue,
    };
  });
}

const SAMPLE_MACRO: HomeMacroSnapshot = {
  blsUpdatedLabel: "Nov 2026",
  cpiSeries: [
    {
      id: "CUUR0000SA0",
      label: "All Items (Headline CPI)",
      shortLabel: "All Items",
      group: "core",
      latestValue: 336.04,
      latestLabel: "Nov 2026",
      yoyPercent: 2.8,
      points: makeMonthlyPoints(326.8, 336.04),
    },
    {
      id: "CUUR0000SAF11",
      label: "Groceries",
      shortLabel: "Groceries",
      group: "core",
      latestValue: 323.5,
      latestLabel: "Nov 2026",
      yoyPercent: 2.1,
      points: makeMonthlyPoints(316.8, 323.5),
    },
    {
      id: "CUUR0000SEEE",
      label: "Tech & Electronics",
      shortLabel: "Tech & IT",
      group: "shopping",
      latestValue: 99.2,
      latestLabel: "Nov 2026",
      yoyPercent: -3.4,
      points: makeMonthlyPoints(102.7, 99.2),
    },
    {
      id: "CUUR0000SETA02",
      label: "Used Cars & Trucks",
      shortLabel: "Used Cars",
      group: "autoHealth",
      latestValue: 177.2,
      latestLabel: "Nov 2026",
      yoyPercent: -1.2,
      points: makeMonthlyPoints(179.3, 177.2),
    },
  ],
  stapleSeries: [
    {
      id: "APU0000708111",
      label: "Eggs (Grade A, Large)",
      shortLabel: "Eggs",
      group: "staple",
      unit: "/ doz",
      latestValue: 2.3,
      latestLabel: "Nov 2026",
      yoyPercent: -15.4,
      points: makeMonthlyPoints(2.72, 2.3),
    },
    {
      id: "APU000072610",
      label: "Electricity",
      shortLabel: "Electricity",
      group: "staple",
      unit: "/ kWh",
      latestValue: 0.194,
      latestLabel: "Nov 2026",
      yoyPercent: 4.3,
      points: makeMonthlyPoints(0.186, 0.194),
    },
  ],
  unemploymentSeries: {
    id: "LNS14000000",
    label: "U.S. Unemployment Rate",
    shortLabel: "Unemployment",
    group: "labor",
    unit: "%",
    latestValue: 4.0,
    latestLabel: "Nov 2026",
    yoyPercent: 2.5,
    points: makeMonthlyPoints(3.9, 4.0),
  },
  wageSeries: {
    id: "CES0500000003",
    label: "Private Avg Hourly Earnings",
    shortLabel: "Hourly Wage",
    group: "labor",
    unit: "/ hr",
    latestValue: 38.1,
    latestLabel: "Nov 2026",
    yoyPercent: 4.1,
    points: makeMonthlyPoints(36.6, 38.1),
  },
  fxDate: "2026-12-18",
  fxCurrencies: [
    {
      code: "EUR",
      label: "Euro",
      symbol: "€",
      latestRate: 0.934,
      change90dPercent: 1.5,
      points: [
        { date: "2026-09-20", rate: 0.92, indexed: 100 },
        { date: "2026-12-18", rate: 0.934, indexed: 101.52 },
      ],
    },
    {
      code: "JPY",
      label: "Japanese Yen",
      symbol: "¥",
      latestRate: 161.5,
      change90dPercent: -1.1,
      points: [
        { date: "2026-09-20", rate: 163.3, indexed: 100 },
        { date: "2026-12-18", rate: 161.5, indexed: 98.9 },
      ],
    },
  ],
};

describe("HomeMacroDashboard", () => {
  beforeEach(() => {
    capturedCharts.length = 0;
  });

  it("renders consolidated 3-card BLS + ECB macro section with tabbed views", () => {
    render(
      <HomeMacroDashboard
        macro={SAMPLE_MACRO}
        backendInflationSeries={[]}
        macroCopy={MACRO_COPY}
      />,
    );

    expect(screen.getByText("BLS · Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("+2.80%")).toBeInTheDocument();
    expect(screen.getByText("+1.30%")).toBeInTheDocument();
    expect(screen.getByText("4.0%")).toBeInTheDocument();
    expect(screen.getByText("€0.934")).toBeInTheDocument();

    // Only 3 chart surfaces rendered across the consolidated 3 cards
    expect(screen.getAllByTestId("modern-chart-surface")).toHaveLength(3);

    // Switch CPI presets & YoY/Index mode inside Card 1
    fireEvent.click(screen.getByRole("button", { name: "Shopping & Tech" }));
    fireEvent.click(screen.getByRole("button", { name: "Auto & Health" }));
    fireEvent.click(screen.getByRole("switch"));

    // Switch Card 1 tabs: By Category -> Wages & Jobs -> Unemployment -> CPI Trends
    fireEvent.click(screen.getByRole("button", { name: "By Category" }));
    expect(
      screen.getByText(/12-month YoY inflation across 11 BLS consumer categories/i),
    ).toBeInTheDocument();
    expect(capturedCharts.some((entry) => entry.option?.chart === "bar")).toBe(
      true,
    );

    fireEvent.click(screen.getByRole("button", { name: "Wages & Jobs" }));
    expect(
      screen.getByText(/Hourly earnings growth vs\. headline CPI inflation/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Unemployment" }));
    expect(
      screen.getByText(/Seasonally adjusted U\.S\. unemployment rate/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "CPI Trends" }));

    // Verify initial charts: Inflation line (hidePoints + High/Low markers), Staple line, and FX 90d Change bar chart
    const initialLineCharts = capturedCharts.filter(
      (entry) => entry.option?.chart === "line",
    );
    expect(initialLineCharts.length).toBeGreaterThanOrEqual(2);
    for (const chart of initialLineCharts) {
      expect(chart.option?.hidePoints).toBe(true);
      expect(Array.isArray(chart.option?.markers)).toBe(true);
    }
    expect(
      capturedCharts.some(
        (entry) =>
          entry.option?.chart === "bar" && entry.option?.indexBy === "currency",
      ),
    ).toBe(true);

    // Toggle FX currency view via filter (switches from 90d Change bar -> tight-scaled EUR line) and back
    fireEvent.click(screen.getByRole("button", { name: "EUR" }));
    const fxLine = capturedCharts.find(
      (entry) =>
        entry.option?.chart === "line" &&
        entry.option?.yTitle === "USD / EUR",
    );
    expect(fxLine?.option?.hidePoints).toBe(true);
    expect(typeof fxLine?.option?.yMin).toBe("number");
    expect((fxLine?.option?.yMin as number) > 0.85).toBe(true);
    expect((fxLine?.option?.yMax as number) < 1).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /USD\/EUR/i }));

    // Verify Everyday Price Basket removes the USD axis title and formats Y-axis ticks with "$"
    const eggsStapleChart = capturedCharts.find(
      (entry) =>
        entry.option?.chart === "line" &&
        Array.isArray(entry.option?.data) &&
        (entry.option.data as Array<{ id?: string }>)[0]?.id === "Eggs",
    );
    expect(eggsStapleChart).toBeDefined();
    expect(eggsStapleChart?.option?.yTitle).toBeUndefined();
    const formatEggsYTick = eggsStapleChart?.option?.formatYTick as
      | ((value: number) => string)
      | undefined;
    expect(formatEggsYTick).toBeTypeOf("function");
    expect(formatEggsYTick?.(2.5)).toBe("$2.50");

    // Switch Everyday Price Basket staple to Electricity (3 decimal kWh formatting) in Card 2
    fireEvent.click(screen.getByRole("button", { name: /Electricity/i }));
    expect(screen.getAllByText(/\$0\.194/).length).toBeGreaterThanOrEqual(1);
    const electricityChart = capturedCharts.find(
      (entry) =>
        entry.option?.chart === "line" &&
        Array.isArray(entry.option?.data) &&
        (entry.option.data as Array<{ id?: string }>)[0]?.id === "Electricity",
    );
    expect(electricityChart).toBeDefined();
    expect(electricityChart?.option?.yTitle).toBeUndefined();
    const formatElectricityYTick = electricityChart?.option?.formatYTick as
      | ((value: number) => string)
      | undefined;
    expect(formatElectricityYTick?.(0.194)).toBe("$0.194");
  });

  it("handles high/low CPI tones and missing optional macro sub-series", () => {
    render(
      <HomeMacroDashboard
        macro={{
          ...SAMPLE_MACRO,
          cpiSeries: [
            {
              ...SAMPLE_MACRO.cpiSeries[0],
              yoyPercent: 3.6,
            },
          ],
          unemploymentSeries: null,
          wageSeries: null,
          stapleSeries: [],
          fxCurrencies: [],
        }}
        backendInflationSeries={[]}
        macroCopy={MACRO_COPY}
      />,
    );

    // Only Card 1 renders when staples & FX are absent
    expect(screen.getAllByTestId("modern-chart-surface")).toHaveLength(1);
    expect(screen.getByText("+3.60%")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Wages & Jobs" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("ECB FX")).not.toBeInTheDocument();
  });

  it("falls back to single backend inflation card when live macro data is absent", () => {
    const backendRows = Array.from({ length: 14 }, (_, idx) => ({
      year: idx < 12 ? "2025" : "2026",
      periodName: [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ][idx % 12],
      value: String(300 + idx),
    })).reverse();

    render(
      <HomeMacroDashboard
        macro={null}
        backendInflationSeries={[
          {
            name: "US CPI",
            data: { Results: { series: [{ data: backendRows }] } },
          },
        ]}
        macroCopy={MACRO_COPY}
      />,
    );

    expect(screen.getAllByTestId("modern-chart-surface")).toHaveLength(1);
    expect(screen.getByText("chart:line")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByText("Index")).toBeInTheDocument();
  });
});
