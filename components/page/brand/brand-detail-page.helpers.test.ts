import { describe, expect, it } from "vitest";

import {
  buildBrandDetailDerivedData,
  buildBrandFamilyHref,
  buildBrandHeroStats,
  buildBrandReferenceHrefs,
  getHref,
  readBrandSocialSummary,
  resolveBrandActiveTab,
} from "./brand-detail-page.helpers";

describe("brand-detail-page helpers", () => {
  it("normalizes external brand links and knowledge-base hrefs", () => {
    expect(getHref("apple.com")).toBe("https://apple.com");
    expect(getHref("https://apple.com")).toBe("https://apple.com");
    expect(
      buildBrandReferenceHrefs(
        {
          url: "apple.com",
          wiki_query_title: "Apple_Inc.",
        },
        "Apple",
      ),
    ).toEqual({
      href: "https://apple.com",
      wikiHref: "https://en.wikipedia.org/wiki/Apple_Inc.",
      crunchbaseHref: "https://www.crunchbase.com/organization/apple",
    });
  });

  it("reads brand social aggregates and builds hero stats", () => {
    expect(
      readBrandSocialSummary({
        social: {
          watchings: "12",
          likecount: 8,
          commentcount: "5",
          reviewcount: 3,
          views: {
            count: "200",
          },
          ratings: {
            _avg: {
              rating: 7.4,
            },
            _count: {
              rating: 6,
            },
          },
        },
      }),
    ).toEqual({
      siteRating: 3.7,
      watchers: 12,
      likes: 8,
      comments: 5,
      reviews: 3,
      viewCount: 200,
      discussionCount: 5,
    });
    expect(
      buildBrandHeroStats({
        social: {
          watchings: 1,
          likecount: 2,
          commentcount: 3,
          views: { count: 4 },
        },
      }),
    ).toEqual([
      { label: "watching", value: "1", kind: "watching" },
      { label: "rating", value: "N/A", kind: "rating", count: 0 },
      { label: "likes", value: "2", kind: "likes" },
      { label: "comments", value: "3", kind: "comments" },
      { label: "views", value: "4", kind: "views" },
    ]);
  });

  it("resolves tabs and family hrefs from the current brand view", () => {
    expect(resolveBrandActiveTab("info")).toBe("family");
    expect(resolveBrandActiveTab("discussion")).toBe("discussion");
    expect(
      buildBrandFamilyHref(
        "brand-1",
        [{ pkey: "family-1", name: "MacBook" }],
        null,
        "2025",
      ),
    ).toBe("/brand-detail/brand-1/family/family-1/2025");
  });

  it("builds the combined derived brand detail payload", () => {
    const derived = buildBrandDetailDerivedData({
      entityId: "brand-1",
      entity: {
        url: "apple.com",
        social: {
          commentcount: 4,
        },
      },
      families: [{ pkey: "family-1", name: "MacBook" }],
      selectedFamilyId: null,
      selectedYear: null,
      currentView: "analytics",
      trendData: null,
      keywordNews: null,
      title: "Apple",
    });

    expect(derived.activeTab).toBe("analytics");
    expect(derived.familyHref).toBe("/brand-detail/brand-1/family/family-1");
    expect(derived.discussionCount).toBe(4);
    expect(derived.href).toBe("https://apple.com");
  });
});
