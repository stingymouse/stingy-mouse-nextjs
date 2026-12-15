import { describe, expect, it } from "vitest";

import {
  buildComparisonOption,
  buildExperienceOption,
  readAverageRating,
  readExperienceCount,
  readNestedName,
  readNumber,
} from "./brand-analytics-section.helpers";

describe("brand-analytics-section helpers", () => {
  it("reads numeric and averaged rating values from stats payloads", () => {
    expect(readNumber("42")).toBe(42);
    expect(readNumber("nope")).toBeNull();
    expect(
      readAverageRating(
        {
          brand_avg_rating: {
            _avg: {
              rating: "8.6",
            },
          },
        },
        "brand_avg_rating",
      ),
    ).toBe(4.3);
  });

  it("reads experience counts from direct and nested aggregate shapes", () => {
    expect(readExperienceCount({ _count: 5 })).toBe(5);
    expect(readExperienceCount({ _count: { experience_id: "7" } })).toBe(7);
    expect(readExperienceCount({})).toBe(0);
  });

  it("builds brand comparison and experience chart options", () => {
    const stats = {
      brand_avg_rating: { _avg: { rating: 8 } },
      brand_item_aggr_avg_rating: { _avg: { rating: 7 } },
      brand_top_exps: [
        { name: "Reliable", _count: 4 },
        { name: "Premium", _count: { experience_id: 2 } },
      ],
      brand_item_top_exps: [
        { name: "Reliable", _count: 1 },
        { name: "Expensive", _count: 3 },
      ],
    };

    const comparison = buildComparisonOption("Apple", stats);
    const experiences = buildExperienceOption(stats);

    expect(comparison?.chart).toBe("bar");
    const comparisonRows =
      comparison && comparison.chart === "bar" ? comparison.data : [];
    expect(comparisonRows.map((row) => row.name)).toEqual(["Apple", "Related Items"]);
    expect(comparisonRows.map((row) => row.rating)).toEqual([4, 3.5]);
    expect(experiences?.chart).toBe("bar");
    const experienceRows =
      experiences && experiences.chart === "bar" ? experiences.data : [];
    expect(experienceRows.map((row) => row.label)).toEqual(["Reliable", "Premium", "Expensive"]);
    expect(experienceRows.map((row) => row.Brand)).toEqual([4, 2, 0]);
    expect(experienceRows.map((row) => row.Items)).toEqual([1, 0, 3]);
  });

  it("reads nested names and returns null for empty chart inputs", () => {
    expect(readNestedName({ name: "MacBook" })).toBe("MacBook");
    expect(readNestedName(null)).toBeNull();
    expect(buildComparisonOption("Apple", null)).toBeNull();
    expect(buildExperienceOption(null)).toBeNull();
  });
});
