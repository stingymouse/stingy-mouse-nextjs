import { describe, expect, it } from "vitest";

import {
  readBuyingConditions,
  readNestedName,
  readNewsSocialMetrics,
} from "./news-detail-page.helpers";

describe("news-detail-page helpers", () => {
  it("reads nested names and buying conditions safely", () => {
    expect(readNestedName({ name: "MacBook Pro" })).toBe("MacBook Pro");
    expect(readNestedName({ title: "Nope" })).toBeNull();
    expect(
      readBuyingConditions({
        buying_condition: ["Coupon", "", "Membership required", 1],
      }),
    ).toEqual(["Coupon", "Membership required"]);
    expect(readBuyingConditions(null)).toEqual([]);
  });

  it("derives news social metrics from aggregate payloads", () => {
    expect(
      readNewsSocialMetrics({
        social: {
          views: { count: "120" },
          commentcount: 9,
          likecount: "8",
          watchings: 4,
          reviewcount: "3",
          ratings: {
            _avg: {
              rating: 7.6,
            },
            _count: {
              rating: 5,
            },
          },
        },
      }),
    ).toEqual({
      viewCount: 120,
      commentCount: 9,
      likeCount: 8,
      watchings: 4,
      avgRating: 3.8,
      reviewCount: 3,
    });
    expect(readNewsSocialMetrics(null)).toEqual({
      viewCount: null,
      commentCount: 0,
      likeCount: 0,
      watchings: 0,
      avgRating: null,
      reviewCount: 0,
    });
  });
});
