import { describe, expect, it } from "vitest";

import {
  groupBrandFamilyItemsByYear,
  resolveInitialBrandFamilyYear,
  sortBrandFamilyItems,
  sortBrandFamilyYears,
} from "./brand-family-panel.helpers";

describe("brand-family-panel helpers", () => {
  it("sorts family items by descending year then title", () => {
    expect(
      sortBrandFamilyItems([
        { name: "MacBook Pro", year: 2024 },
        { name: "MacBook Air", year: 2025 },
        { name: "MacBook", year: "2025" },
        { name: "Legacy" },
      ]).map((item) => item.name),
    ).toEqual(["MacBook", "MacBook Air", "MacBook Pro", "Legacy"]);
  });

  it("groups items by year and resolves the initial accordion year", () => {
    const itemsByYear = groupBrandFamilyItemsByYear([
      { name: "MacBook Air", year: 2025 },
      { name: "MacBook Pro", year: "2024" },
      { name: "Legacy" },
    ]);
    const years = sortBrandFamilyYears(itemsByYear);

    expect(itemsByYear).toEqual({
      "2025": [{ name: "MacBook Air", year: 2025 }],
      "2024": [{ name: "MacBook Pro", year: "2024" }],
      Unknown: [{ name: "Legacy" }],
    });
    expect(years).toEqual(["2025", "2024", "Unknown"]);
    expect(resolveInitialBrandFamilyYear("2024", itemsByYear, years)).toBe("2024");
    expect(resolveInitialBrandFamilyYear("2023", itemsByYear, years)).toBe("2025");
  });
});
