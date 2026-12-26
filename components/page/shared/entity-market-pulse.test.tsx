import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const chartMock = vi.fn();

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: (props: { option: unknown; emptyMessage: string }) => {
    chartMock(props);
    return (
      <div data-testid="modern-chart-surface">
        {props.option ? JSON.stringify(props.option) : props.emptyMessage}
      </div>
    );
  },
}));

import {
  EntityGoogleTrendCard,
  extractTrendTimelinePoints,
  summarizeTrendPoints,
} from "./entity-google-trend-card";
import { EntityRecentArticlesCard } from "./entity-recent-articles-card";
import { EntityShareButton } from "./entity-share-button";

const sampleTrendData = {
  default: {
    timelineData: [
      { formattedTime: "Jan 1, 2025", value: [40] },
      { formattedTime: "Apr 1, 2025", value: [45] },
      { formattedTime: "Jul 1, 2025", value: [50] },
      { formattedTime: "Oct 1, 2025", value: [60] },
      { formattedTime: "Jan 1, 2026", value: [75] },
      { formattedTime: "Apr 1, 2026", value: [100] },
      { formattedTime: "Jul 1, 2026", value: [82] },
      { formattedTime: "Oct 1, 2026", value: [90] },
    ],
  },
};

describe("EntityGoogleTrendCard", () => {
  it("extracts timeline points, renders KPI metrics, and switches range and chart style", () => {
    const points = extractTrendTimelinePoints(sampleTrendData);
    expect(points).toHaveLength(8);
    expect(summarizeTrendPoints(points)).toMatchObject({
      average: 68,
      peak: { value: 100, label: "Apr 1, 2026" },
      latest: { value: 90, label: "Oct 1, 2026" },
    });

    render(
      <EntityGoogleTrendCard
        option={null}
        trendData={sampleTrendData}
        entityTitle="Apple"
        emptyMessage="No trends"
      />,
    );

    expect(screen.getByRole("heading", { name: "Google Search Interest" })).toBeInTheDocument();
    expect(screen.getByText("Latest")).toBeInTheDocument();
    expect(screen.getByText("Peak")).toBeInTheDocument();
    expect(screen.getByText("Average")).toBeInTheDocument();
    expect(screen.getByTestId("modern-chart-surface")).toHaveTextContent('"chart":"line"');

    fireEvent.click(screen.getByRole("button", { name: "Bars" }));
    expect(screen.getByTestId("modern-chart-surface")).toHaveTextContent('"chart":"bar"');

    fireEvent.click(screen.getByRole("button", { name: "6M" }));
    expect(screen.getByRole("button", { name: "6M" })).toHaveAttribute("aria-pressed", "true");
  });

  it("falls back to the prebuilt option or empty state when raw trendData is missing", () => {
    render(
      <EntityGoogleTrendCard
        option={null}
        emptyMessage="Trend data unavailable"
      />,
    );

    expect(screen.getByText("Trend data unavailable")).toBeInTheDocument();
  });
});

describe("EntityRecentArticlesCard", () => {
  it("renders source domains, article count, and expands hidden articles", () => {
    const articles = Array.from({ length: 7 }, (_, index) => ({
      title: `Coverage story ${index + 1}`,
      url: `https://www.reuters.com/story-${index + 1}`,
      source: { name: "Reuters" },
    }));

    render(
      <EntityRecentArticlesCard
        articles={articles}
        emptyMessage="No coverage"
        initialVisibleCount={5}
      />,
    );

    expect(screen.getByText("7 articles")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Coverage story 1" })).toHaveAttribute(
      "href",
      "https://www.reuters.com/story-1",
    );
    expect(screen.queryByRole("link", { name: "Coverage story 6" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show all 7 articles" }));
    expect(screen.getByRole("link", { name: "Coverage story 6" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show fewer articles" })).toBeInTheDocument();
  });
});

describe("EntityShareButton", () => {
  it("copies the entity link and announces copied confirmation", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<EntityShareButton title="Costco" path="/site-detail/site-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy link for Costco" }));

    expect(await screen.findByText("Copied")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/site-detail/site-1`);
  });
});
