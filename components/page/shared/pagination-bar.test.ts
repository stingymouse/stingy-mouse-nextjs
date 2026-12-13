import { describe, expect, it } from "vitest";

import { buildPaginationTokens } from "./pagination-bar";

describe("buildPaginationTokens", () => {
  it("returns all pages when total pages is small", () => {
    expect(buildPaginationTokens(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPaginationTokens(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("adds ellipsis cleanly near the start, middle, and end", () => {
    expect(buildPaginationTokens(1, 20)).toEqual([1, 2, 3, 4, "ellipsis", 20]);
    expect(buildPaginationTokens(10, 20)).toEqual([
      1,
      "ellipsis",
      9,
      10,
      11,
      "ellipsis",
      20,
    ]);
    expect(buildPaginationTokens(20, 20)).toEqual([
      1,
      "ellipsis",
      17,
      18,
      19,
      20,
    ]);
  });
});
