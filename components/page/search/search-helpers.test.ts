import { beforeEach, describe, expect, it } from "vitest";

import {
  buildSuggestionSummary,
  clearRecentSearches,
  extractDisplayHost,
  formatSearchPrice,
  parseNumericValue,
  readLegacyMouseUpdatePreference,
  readRecentSearches,
  recordRecentSearch,
  resolveSearchEntityHref,
  resolveSearchSubmitTarget,
  splitHighlightSegments,
  sumSearchCounts,
  writeLegacyMouseUpdatePreference,
} from "@/components/page/search/search-helpers";
import type { SearchAutocompleteBundle } from "@/lib/stingy-mouse-api";

const EMPTY_GROUP = { items: [], totalCount: 0 };

function makeBundle(
  overrides: Partial<SearchAutocompleteBundle> = {},
): SearchAutocompleteBundle {
  return {
    brands: EMPTY_GROUP,
    items: EMPTY_GROUP,
    sites: EMPTY_GROUP,
    events: EMPTY_GROUP,
    news: EMPTY_GROUP,
    ...overrides,
  };
}

describe("search-helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("resolves detail hrefs for all five entity kinds", () => {
    expect(resolveSearchEntityHref("brand", "b-1")).toBe("/brand-detail/b-1");
    expect(resolveSearchEntityHref("item", "i-1")).toBe("/item-detail/i-1");
    expect(resolveSearchEntityHref("site", "s-1")).toBe("/site-detail/s-1");
    expect(resolveSearchEntityHref("event", "e-1")).toBe("/event-list/view/e-1");
    expect(resolveSearchEntityHref("news", "n-1")).toBe("/news-detail/n-1");
  });

  it("formats numeric and decimal string prices and extracts clean display hosts", () => {
    expect(parseNumericValue(199)).toBe(199);
    expect(parseNumericValue("199.95")).toBe(199.95);
    expect(parseNumericValue("not-a-number")).toBeNull();
    expect(formatSearchPrice(499, "en")).toBe("$499");
    expect(formatSearchPrice("499.50", "en")).toBe("$499.50");
    expect(formatSearchPrice(null, "en")).toBeNull();

    expect(extractDisplayHost("https://www.apple.com/store")).toBe("apple.com");
    expect(extractDisplayHost("bestbuy.com")).toBe("bestbuy.com");
    expect(extractDisplayHost("")).toBeNull();
  });

  it("builds grouped suggestions across all 5 entity types and deduplicates by href", () => {
    const bundle = makeBundle({
      brands: {
        items: [
          { pkey: "b-1", name: "Apple", url: "https://www.apple.com" },
          { pkey: "b-1", name: "Apple", url: "https://www.apple.com" },
        ],
        totalCount: 1,
      },
      items: {
        items: [
          {
            pkey: "i-1",
            name: "MacBook Pro",
            model: "M4",
            year: 2025,
            Brand: { pkey: "b-1", name: "Apple" },
          },
        ],
        totalCount: 12,
      },
      sites: {
        items: [{ pkey: "s-1", name: "Apple Store", url: "https://store.apple.com" }],
        totalCount: 1,
      },
      events: {
        items: [
          {
            pkey: "e-1",
            name: "Apple Keynote",
            event_type: "Launch",
            location: "Cupertino",
            start_time: "2026-09-10T17:00:00Z",
          },
        ],
        totalCount: 1,
      },
      news: {
        items: [
          {
            pkey: "n-1",
            title: "Apple AirPods Pro Drop",
            price: "189.99",
            Site: { pkey: "s-1", name: "Apple Store" },
          },
        ],
        totalCount: 20,
      },
    });

    const summary = buildSuggestionSummary(bundle, "en");
    expect(summary.groups.map((group) => group.kind)).toEqual([
      "brand",
      "item",
      "site",
      "event",
      "news",
    ]);
    expect(summary.totalMatches).toBe(35);
    expect(summary.singleMatch).toBeNull();
    expect(summary.flatItems[0].subtitle).toBe("apple.com");
    expect(summary.flatItems[1].subtitle).toBe("Apple · M4 · 2025");
    expect(summary.flatItems[3].subtitle).toBe("Launch · Cupertino");
    expect(summary.flatItems[4].meta).toBe("$189.99");
  });

  it("navigates directly to entity detail when exactly one result matches and to results page otherwise", () => {
    const singleEventBundle = makeBundle({
      events: {
        items: [{ pkey: "evt-42", name: "Prime Day" }],
        totalCount: 1,
      },
    });

    expect(resolveSearchSubmitTarget(singleEventBundle, "Prime Day", "en")).toEqual({
      kind: "entity",
      href: "/event-list/view/evt-42",
      label: "Prime Day",
      entityKind: "event",
    });

    const multiBundle = makeBundle({
      brands: { items: [{ pkey: "b-1", name: "Apple" }], totalCount: 1 },
      sites: { items: [{ pkey: "s-1", name: "Apple" }], totalCount: 1 },
    });

    expect(resolveSearchSubmitTarget(multiBundle, "apple", "en")).toEqual({
      kind: "results",
      href: "/search/keyword/apple",
    });

    expect(resolveSearchSubmitTarget(null, "apple", "en", "items")).toEqual({
      kind: "results",
      href: "/search/keyword/apple/tab/items",
    });

    expect(resolveSearchSubmitTarget(null, "apple", "en", "all")).toEqual({
      kind: "results",
      href: "/search/keyword/apple",
    });
  });

  it("splits matched query tokens safely without regex injection", () => {
    expect(splitHighlightSegments("Apple MacBook Pro (M4)", "apple (m4)")).toEqual([
      { text: "Apple", matched: true },
      { text: " MacBook Pro ", matched: false },
      { text: "(M4)", matched: true },
    ]);

    expect(splitHighlightSegments("Apple", "a")).toEqual([
      { text: "Apple", matched: false },
    ]);
  });

  it("sums counts across all 5 types and manages recent searches + mouse update preference", () => {
    expect(
      sumSearchCounts({ news: 20, items: 87, sites: 1, brands: 1, events: 3 }),
    ).toBe(112);

    expect(readLegacyMouseUpdatePreference()).toBe(false);
    writeLegacyMouseUpdatePreference(true);
    expect(readLegacyMouseUpdatePreference()).toBe(true);

    expect(readRecentSearches()).toEqual([]);
    recordRecentSearch("apple");
    recordRecentSearch("sony");
    recordRecentSearch("Apple");
    expect(readRecentSearches()).toEqual(["Apple", "sony"]);

    clearRecentSearches();
    expect(readRecentSearches()).toEqual([]);
  });
});
