import { describe, expect, it } from "vitest";

import {
  buildNewsPath,
  buildSiteNewsPagination,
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

  it("builds stable site news paths and pagination links", () => {
    expect(buildNewsPath("site 1", 1, "created_at", false)).toBe("/site-detail/site%201");
    expect(buildNewsPath("site-1", 3, "popular", true)).toBe(
      "/site-detail/site-1?page=3&sort=popular&includeCrawled=1",
    );
    expect(
      buildSiteNewsPagination("site-1", 2, "popular", true, 25, 10),
    ).toEqual({
      totalPages: 3,
      previousHref: "/site-detail/site-1?sort=popular&includeCrawled=1",
      nextHref: "/site-detail/site-1?page=3&sort=popular&includeCrawled=1",
    });
    expect(
      buildSiteNewsPagination("site-1", 1, "created_at", false, null, 10),
    ).toEqual({
      totalPages: null,
      previousHref: null,
      nextHref: "/site-detail/site-1?page=2",
    });
  });
});
