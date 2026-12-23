import { describe, expect, it } from "vitest";

import {
  buildItemHeroStats,
  buildLatestItemNewsSummary,
  looksLikeHtml,
  parseResourceLinks,
  readItemSocialSummary,
  readNestedEntity,
  resolveItemActiveTab,
} from "./item-detail-page.helpers";

describe("item-detail-page helpers", () => {
  it("reads nested item entities and resource links safely", () => {
    expect(readNestedEntity({ Brand: { pkey: "brand-1" } }, "Brand")).toEqual({ pkey: "brand-1" });
    expect(readNestedEntity(null, "Brand")).toBeNull();
    expect(
      parseResourceLinks(
        '[{"title":"Specs","link":"https://example.com/specs"},{"title":"XSS","link":"javascript:alert(1)"},{"title":"Data","link":"data:text/html,hi"},{"bad":true}]',
      ),
    ).toEqual([{ title: "Specs", link: "https://example.com/specs" }]);
    expect(parseResourceLinks("not-json")).toEqual([]);
  });

  it("detects html descriptions and derives item social summary", () => {
    expect(looksLikeHtml("<p>hello</p>")).toBe(true);
    expect(looksLikeHtml("plain **markdown**")).toBe(false);
    expect(
      readItemSocialSummary({
        social: {
          views: { count: "120" },
          ratings: { _avg: { rating: 7.4 }, _count: 6 },
          commentcount: 9,
          reviewcount: 3,
          watchings: "5",
          likecount: 7,
        },
      }),
    ).toEqual({
      views: 120,
      rating: 7.4,
      commentCount: 9,
      discussionCount: 9,
      reviewCount: 6,
      watchers: 5,
      likes: 7,
    });
  });

  it("builds item hero stats and resolves tabs", () => {
    expect(
      buildItemHeroStats({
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
      { label: "comments", value: "3", kind: "comments" },
      { label: "views", value: "4", kind: "views" },
    ]);
    expect(resolveItemActiveTab("overview")).toBe("discussion");
    expect(resolveItemActiveTab("analytics")).toBe("discussion");
    expect(resolveItemActiveTab("news")).toBe("discussion");
    expect(resolveItemActiveTab("resources")).toBe("resources");
  });

  it("extracts the latest related news summary for resources panel", () => {
    expect(
      buildLatestItemNewsSummary({
        News: [
          {
            pkey: "news-1",
            price: 100,
            shipping: 5,
            incentive_amount: 10,
            updated_at: "2026-05-21T12:00:00.000Z",
          },
        ],
      }),
    ).toMatchObject({
      latestNewsId: "news-1",
      latestNewsPrice: "$95",
      latestNewsUpdated: "May 21, 2026",
    });
  });
});
