import { describe, expect, it } from "vitest";

import {
  buildLegacyListPath,
  buildLegacySearchPath,
  buildLegacySearchResultsPath,
  parseLegacyKeyValueSegments,
  parseLegacyListSegments,
  parseLegacySearchSegments,
} from "./legacy-route";

describe("legacy-route", () => {
  it("parses alternating key-value segments and decodes values", () => {
    expect(
      parseLegacyKeyValueSegments(["keyword", "MacBook%20Pro", "tab", "news"]),
    ).toEqual({
      keyword: "MacBook Pro",
      tab: "news",
    });
    expect(
      parseLegacyKeyValueSegments(["keyword", "50%25%20off", "raw", "50%off"]),
    ).toEqual({
      keyword: "50% off",
      raw: "50%off",
    });
    expect(parseLegacyKeyValueSegments(["page"])).toEqual({});
  });

  it("parses list segments with sane defaults", () => {
    expect(parseLegacyListSegments(["page", "3", "sort", "popular"])).toEqual({
      page: 3,
      sort: "popular",
    });
    expect(parseLegacyListSegments(["page", "0"])).toEqual({
      page: 1,
      sort: "",
    });
  });

  it("builds legacy list paths without extra segments", () => {
    expect(buildLegacyListPath("/item-list")).toBe("/item-list");
    expect(buildLegacyListPath("/item-list", 2)).toBe("/item-list/page/2");
    expect(buildLegacyListPath("/item-list", 1, "asc")).toBe("/item-list/page/1/sort/asc");
  });

  it("builds search paths and query-string result paths", () => {
    expect(buildLegacySearchPath("MacBook Pro", "news & deals")).toBe(
      "/search/keyword/MacBook%20Pro/tab/news%20%26%20deals",
    );
    expect(
      buildLegacySearchResultsPath("MacBook Pro", "items", {
        page: 4,
        sort: "popular",
        includeCrawled: true,
      }),
    ).toBe(
      "/search/keyword/MacBook%20Pro/tab/items?page=4&sort=popular&includeCrawled=1",
    );
    expect(parseLegacySearchSegments(["keyword", "MacBook%20Pro", "tab", "brands"])).toEqual({
      keyword: "MacBook Pro",
      tab: "brands",
    });
  });
});
