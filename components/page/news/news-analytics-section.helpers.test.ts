import { describe, expect, it } from "vitest";

import {
  buildPricingHistoryEntries,
  buildPricingPredictionSeries,
  buildRecentNewsPoints,
  formatCurrency,
  getComparisonGuidance,
  getNestedEntity,
  getRatingIconPath,
  normalizeChartDateValue,
  readAverageRating,
  readConditionLabel,
  readRatingCount,
  readSiteLabel,
  readTopExperiences,
} from "./news-analytics-section.helpers";

describe("news-analytics-section helpers", () => {
  it("reads nested stats, counts, and top experiences from mixed backend shapes", () => {
    const nestedStats = {
      site_avg_rating: {
        objective: {
          _avg: {
            rating: 8,
          },
        },
        _count: 14,
      },
      site_top_exps: [{ name: "Fast shipping", _count: 5 }, "skip"],
    };

    expect(readAverageRating(nestedStats)).toBe(4);
    expect(readRatingCount(nestedStats)).toBe(14);
    expect(readTopExperiences(nestedStats, "site_top_exps")).toEqual([
      { name: "Fast shipping", _count: 5 },
    ]);
  });

  it("normalizes chart dates, labels, and currency formatting", () => {
    expect(normalizeChartDateValue("2026-05-21 10:30:00")).toMatch(
      /^2026-05-21T\d{2}:30:00\.000Z$/,
    );
    expect(normalizeChartDateValue("not-a-date")).toBeNull();
    expect(normalizeChartDateValue("not-a-dateZ")).toBeNull();
    expect(normalizeChartDateValue("not-a-date+08:00")).toBeNull();
    expect(formatCurrency(199)).toBe("$199");
    expect(formatCurrency(199.5)).toBe("$199.50");
    expect(formatCurrency(-15)).toBe("-$15");
    expect(getRatingIconPath(0)).toBe("/assets/theme-mouse/score/a1.svg");
    expect(getRatingIconPath(4.9)).toBe("/assets/theme-mouse/score/c5.svg");
  });

  it("derives seller and condition labels with fallbacks", () => {
    expect(
      readSiteLabel({
        Site: {
          name: "Amazon",
        },
      }),
    ).toBe("Amazon");
    expect(readSiteLabel({})).toBe("Unknown Seller");
    expect(
      readConditionLabel({
        Condition: {
          title: "New",
        },
      }),
    ).toBe("New");
    expect(readConditionLabel({})).toBe("Unknown");
  });

  it("builds sorted pricing history entries and prediction points", () => {
    const entries = buildPricingHistoryEntries([
      {
        title: "Deal 3",
        start_time: "2026-05-03T00:00:00.000Z",
        price: "120",
        shipping: 5,
        incentive_amount: "10",
        Site: { name: "Best Buy" },
      },
      {
        title: "Deal 1",
        start_time: "2026-05-01 00:00:00",
        price: "100",
        shipping: 0,
        incentive_amount: 0,
        Site: { name: "Amazon" },
      },
      {
        title: "Deal 2",
        created_at: "2026-05-02T00:00:00.000Z",
        price: 110,
        shipping: 5,
        incentive_amount: 5,
      },
      {
        title: "Skip",
        start_time: "invalid",
      },
    ]);

    expect(entries.map((entry) => [entry.siteLabel, entry.value])).toEqual([
      ["Amazon", 100],
      ["Unknown Seller", 110],
      ["Best Buy", 115],
    ]);

    const prediction = buildPricingPredictionSeries(entries);
    expect(prediction).toHaveLength(8);
    expect(prediction.every((entry) => typeof entry[0] === "string" && Number.isFinite(entry[1]))).toBe(true);
  });

  it("builds recent-news points and comparison guidance", () => {
    const points = buildRecentNewsPoints([
      {
        updated_at: "2026-05-03T00:00:00.000Z",
        rating: {
          site_avg_rating: {
            objective: {
              _avg: {
                rating: 9,
              },
            },
          },
        },
      },
      {
        created_at: "invalid",
      },
    ]);

    expect(points).toEqual([
      {
        label: "2026-05-03T00:00:00.000Z",
        value: 4.5,
        entity: {
          updated_at: "2026-05-03T00:00:00.000Z",
          rating: {
            site_avg_rating: {
              objective: {
                _avg: {
                  rating: 9,
                },
              },
            },
          },
        },
      },
    ]);

    expect(
      getComparisonGuidance({
        itemStats: {
          objective: {
            _avg: {
              rating: 8.4,
            },
          },
          _count: 10,
        },
        siteStats: {
          objective: {
            _avg: {
              rating: 6.2,
            },
          },
          _count: 4,
        },
        pricingRecords: [],
        recentSiteNews: [],
      }),
    ).toEqual({
      title: "Good item, weaker seller reputation",
      description: "The product looks well regarded, but the store track record suggests more caution.",
    });
  });

  it("reads nested entities from news records", () => {
    expect(
      getNestedEntity(
        {
          Item: {
            pkey: "item-1",
          },
        },
        "Item",
      ),
    ).toEqual({ pkey: "item-1" });
    expect(getNestedEntity(null, "Item")).toBeNull();
  });
});
