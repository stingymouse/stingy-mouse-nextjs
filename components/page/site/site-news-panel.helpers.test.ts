import { describe, expect, it } from "vitest";

import {
  buildNewsPath,
  readNestedName,
  readNewsAverageRating,
  readNewsRatingCount,
} from "./site-news-panel.helpers";

describe("site-news-panel helpers", () => {
  it("reads nested names and aggregated news ratings", () => {
    expect(readNestedName({ name: "Amazon" })).toBe("Amazon");
    expect(
      readNewsAverageRating({
        rating: {
          _avg: {
            rating: 8,
          },
        },
      }),
    ).toBe(4);
    expect(
      readNewsRatingCount({
        rating: {
          _count: 12,
        },
      }),
    ).toBe(12);
    expect(readNewsRatingCount({})).toBeNull();
  });

  it("builds site news paths with filters and optional pages", () => {
    expect(buildNewsPath("site 1", 1, "created_at", false)).toBe("/site-detail/site%201/news");
    expect(buildNewsPath("site-1", 3, "popular", true)).toBe(
      "/site-detail/site-1/news?page=3&sort=popular&includeCrawled=1",
    );
  });
});
