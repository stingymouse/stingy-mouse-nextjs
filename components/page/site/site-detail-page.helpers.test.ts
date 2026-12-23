import { describe, expect, it } from "vitest";

import {
  buildSiteDetailDerivedData,
  buildSiteHeroStats,
  buildSiteReferenceHrefs,
  getSiteHref,
  readSiteSocialSummary,
  resolveSiteActiveTab,
} from "./site-detail-page.helpers";

describe("site-detail-page helpers", () => {
  it("normalizes site hrefs and wiki references", () => {
    expect(getSiteHref("amazon.com")).toBe("https://amazon.com");
    expect(
      buildSiteReferenceHrefs({
        url: "amazon.com",
        wiki_query_title: "Amazon_(company)",
      }),
    ).toEqual({
      href: "https://amazon.com",
      wikiHref: "https://en.wikipedia.org/wiki/Amazon_(company)",
    });
  });

  it("reads site social summary and builds hero stats", () => {
    expect(
      readSiteSocialSummary({
        social: {
          commentcount: "9",
          reviewcount: 3,
          ratings: { _avg: { rating: 8 }, _count: 5 },
          watchings: "4",
          likecount: 2,
          views: { count: "120" },
        },
      }),
    ).toEqual({
      commentCount: 9,
      discussionCount: 9,
      reviewCount: 5,
      rating: 4,
      watchers: 4,
      likes: 2,
      viewCount: 120,
    });
    expect(
      buildSiteHeroStats({
        social: {
          watchings: 1,
          likecount: 2,
          commentcount: 3,
          views: { count: 4 },
        },
      }),
    ).toEqual([
      { label: "bookmarks", value: "1", kind: "bookmarks" },
      { label: "rating", value: "N/A", kind: "rating", count: 0 },
      { label: "comments", value: "3", kind: "comments" },
      { label: "views", value: "4", kind: "views" },
    ]);
  });

  it("resolves active tabs and builds the combined site detail payload", () => {
    expect(resolveSiteActiveTab("categories")).toBe("categories");
    expect(resolveSiteActiveTab(undefined)).toBe("categories");
    expect(resolveSiteActiveTab("unknown")).toBe("categories");
    const derived = buildSiteDetailDerivedData({
      entity: { social: { commentcount: 4 }, url: "amazon.com" },
      currentView: "analytics",
      trendData: null,
    });

    expect(derived.activeTab).toBe("analytics");
    expect(derived.discussionCount).toBe(4);
    expect(derived.href).toBe("https://amazon.com");
  });
});
