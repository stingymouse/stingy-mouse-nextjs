import { describe, expect, it } from "vitest";

import {
  extractCommentedThreads,
  extractPublicNewsTopics,
  extractUserNewsTopics,
  formatAlertFrequency,
  formatPriceAlertRule,
  mergeWatchedItemsWithAlerts,
  mergeWatchedSitesWithAlerts,
  resolveInitialConversationTab,
  resolveInitialWatchlistTab,
  stripHtmlToPlainPreview,
} from "./member-home-helpers";

describe("member-home-helpers", () => {
  it("strips HTML tags safely and truncates long previews", () => {
    expect(stripHtmlToPlainPreview("<p>Great <strong>deal</strong> at Costco!</p>")).toBe(
      "Great deal at Costco!",
    );
    expect(stripHtmlToPlainPreview("a".repeat(200), 20)).toBe(`${"a".repeat(19)}…`);
    expect(stripHtmlToPlainPreview(null)).toBe("");
  });

  it("extracts deduplicated commented threads across news, discussions, and items sorted newest-first", () => {
    const threads = extractCommentedThreads([
      {
        entity_type: "w",
        timestamp: "2026-05-05T00:00:00.000Z",
        User_watch: { Entity: { Item: { pkey: "item-1", name: "Ignored watch" } } },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-01T10:00:00.000Z",
        User_comment: {
          content: "<p>First comment</p>",
          updated_at: "2026-05-01T10:00:00.000Z",
          Entity: { News: { pkey: "news-1", title: "Sony WH-1000XM5 Deal" } },
        },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-03T12:00:00.000Z",
        User_comment: {
          content: "<p>Price dropped again!</p>",
          updated_at: "2026-05-03T12:00:00.000Z",
          Entity: { News: { pkey: "news-1", title: "Sony WH-1000XM5 Deal" } },
        },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-04T09:00:00.000Z",
        User_comment: {
          content: "<p>Use Costco Visa here</p>",
          updated_at: "2026-05-04T09:00:00.000Z",
          Entity: { Discussion: { pkey: "disc-1", title: "Best card for Costco?" } },
        },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-02T08:00:00.000Z",
        User_comment: {
          content: "<p>Solid build quality</p>",
          updated_at: "2026-05-02T08:00:00.000Z",
          Entity: { Item: { pkey: "item-2", name: "MacBook Air" } },
        },
      },
    ]);

    expect(threads).toEqual([
      {
        key: "discussion:disc-1",
        kind: "discussion",
        entityId: "disc-1",
        title: "Best card for Costco?",
        href: "/news-detail/disc-1",
        latestComment: "Use Costco Visa here",
        timestamp: "2026-05-04T09:00:00.000Z",
        commentCount: 1,
      },
      {
        key: "news:news-1",
        kind: "news",
        entityId: "news-1",
        title: "Sony WH-1000XM5 Deal",
        href: "/news-detail/news-1",
        latestComment: "Price dropped again!",
        timestamp: "2026-05-03T12:00:00.000Z",
        commentCount: 2,
      },
      {
        key: "item:item-2",
        kind: "item",
        entityId: "item-2",
        title: "MacBook Air",
        href: "/item-detail/item-2",
        latestComment: "Solid build quality",
        timestamp: "2026-05-02T08:00:00.000Z",
        commentCount: 1,
      },
    ]);
  });

  it("formats price alert rules and frequencies", () => {
    const ruleLabels = {
      anyPriceChange: "Any price change",
      discountLabel: "Discount",
      priceLabel: "Price",
      vsLowest: "vs lowest",
      vsLast: "vs last",
    };
    expect(
      formatPriceAlertRule(
        {
          pkey: "a-1",
          item_id: "i-1",
          enabled: true,
          criteria_type: "any",
          criteria_value: null,
          comparison: null,
          frequency: "now",
        },
        ruleLabels,
      ),
    ).toBe("Any price change");

    expect(
      formatPriceAlertRule(
        {
          pkey: "a-2",
          item_id: "i-2",
          enabled: true,
          criteria_type: "price",
          criteria_value: 299,
          comparison: "lte",
          frequency: "day",
        },
        ruleLabels,
      ),
    ).toBe("Price ≤ $299");

    expect(
      formatPriceAlertRule(
        {
          pkey: "a-3",
          item_id: "i-3",
          enabled: true,
          criteria_type: "percent_lowest",
          criteria_value: 15,
          comparison: "gt",
          frequency: "week",
        },
        ruleLabels,
      ),
    ).toBe("Discount > 15% (vs lowest)");

    const freqLabels = {
      frequencyNow: "Instant",
      frequencyDay: "Daily",
      frequencyWeek: "Weekly",
    };
    expect(formatAlertFrequency("now", freqLabels)).toBe("Instant");
    expect(formatAlertFrequency("day", freqLabels)).toBe("Daily");
    expect(formatAlertFrequency("week", freqLabels)).toBe("Weekly");
  });

  it("resolves deep-linked initial tabs for watchlists and conversations", () => {
    expect(resolveInitialWatchlistTab("watchlists", "brand")).toBe("brand");
    expect(resolveInitialWatchlistTab("watchlists", "site")).toBe("site");
    expect(resolveInitialWatchlistTab("other", "brand")).toBe("item");

    expect(resolveInitialConversationTab("conversations", "liked")).toBe("liked");
    expect(resolveInitialConversationTab("watchlists", "liked")).toBe("commented");
  });

  it("extracts brand and site comments and handles dollar discounts and invalid entity targets", () => {
    const threads = extractCommentedThreads([
      {
        entity_type: "c",
        timestamp: "2026-05-02T10:00:00.000Z",
        User_comment: {
          content: "Great brand",
          Entity: { Brand: { pkey: "brand-1", name: "Sony" } },
        },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-03T10:00:00.000Z",
        User_comment: {
          content: "Fast shipping",
          Entity: { Site: { pkey: "site-1", name: "B&H Photo" } },
        },
      },
      {
        entity_type: "c",
        timestamp: "2026-05-01T10:00:00.000Z",
        User_comment: {
          content: "Missing entity",
          Entity: {},
        },
      },
    ]);

    expect(threads.map((t) => [t.kind, t.href])).toEqual([
      ["site", "/site-detail/site-1"],
      ["brand", "/brand-detail/brand-1"],
    ]);

    expect(
      formatPriceAlertRule(
        {
          pkey: "a-4",
          item_id: "i-4",
          enabled: false,
          criteria_type: "dollar_last",
          criteria_value: 20,
          comparison: null,
          frequency: null,
        },
        {
          anyPriceChange: "Any price change",
          discountLabel: "Discount",
          priceLabel: "Price",
          vsLowest: "vs lowest",
          vsLast: "vs last",
        },
      ),
    ).toBe("Discount > $20 (vs last)");
  });

  it("merges watched items and stores without alerts alongside configured alerts sorted by active status", () => {
    const mergedItems = mergeWatchedItemsWithAlerts(
      [
        { pkey: "item-1", name: "iPad 9th Gen", image: "https://example.com/ipad.png" },
        { pkey: "item-2", name: "Sony WH-1000XM5", image: "https://example.com/sony.png" },
        { pkey: "item-3", name: "AirPods Pro", image: "https://example.com/airpods.png" },
      ],
      [
        {
          pkey: "pn-2",
          item_id: "item-2",
          enabled: false,
          criteria_type: "any",
          criteria_value: null,
          comparison: null,
          frequency: "day",
          Item: { pkey: "item-2", name: "Sony WH-1000XM5" },
        },
        {
          pkey: "pn-3",
          item_id: "item-3",
          enabled: true,
          criteria_type: "price",
          criteria_value: 179,
          comparison: "lte",
          frequency: "now",
          Item: { pkey: "item-3", name: "AirPods Pro" },
        },
      ],
    );

    expect(
      mergedItems.map((entry) => [
        entry.itemId,
        entry.itemImage,
        entry.alert?.enabled ?? null,
      ]),
    ).toEqual([
      ["item-3", "https://example.com/airpods.png", true],
      ["item-2", "https://example.com/sony.png", false],
      ["item-1", "https://example.com/ipad.png", null],
    ]);

    const mergedSites = mergeWatchedSitesWithAlerts(
      [
        { pkey: "site-1", name: "Costco", image: "https://example.com/costco.png" },
        { pkey: "site-2", name: "Target", image: "https://example.com/target.png" },
      ],
      [
        {
          pkey: "sn-2",
          site_id: "site-2",
          enabled: true,
          frequency: "day",
          Site: { pkey: "site-2", name: "Target" },
        },
      ],
    );

    expect(
      mergedSites.map((entry) => [
        entry.siteId,
        entry.siteImage,
        entry.alert?.enabled ?? null,
      ]),
    ).toEqual([
      ["site-2", "https://example.com/target.png", true],
      ["site-1", "https://example.com/costco.png", null],
    ]);
  });

  it("extracts deduplicated news topics prioritizing brands, stores, then items", () => {
    const topics = extractUserNewsTopics(
      [
        { pkey: "b1", name: "Sony" },
        { pkey: "b2", name: "  " },
      ],
      [
        { key: "s1", siteId: "site-1", siteName: "Costco", siteImage: null, alert: null },
        { key: "s2", siteId: "site-2", siteName: "sony", siteImage: null, alert: null },
      ],
      [
        { key: "i1", itemId: "item-1", itemName: "PlayStation 5", itemImage: null, alert: null },
        { key: "i2", itemId: "item-2", itemName: "item-2", itemImage: null, alert: null },
      ],
    );

    expect(topics).toEqual([
      { key: "brand:b1", keyword: "Sony", kind: "brand" },
      { key: "site:site-1", keyword: "Costco", kind: "site" },
      { key: "item:item-1", keyword: "PlayStation 5", kind: "item" },
    ]);
  });

  it("extracts public news topics from trending catalog brands, sites, and items", () => {
    const topics = extractPublicNewsTopics(
      [
        { pkey: "brand-1", name: "Apple" },
        { pkey: "brand-2", name: "brand-2" },
      ],
      [
        { pkey: "site-1", name: "Costco" },
        { pkey: "site-2", name: "apple" },
      ],
      [{ pkey: "item-1", name: "AirPods Pro" }],
    );

    expect(topics).toEqual([
      { key: "brand:brand-1", keyword: "Apple", kind: "brand" },
      { key: "site:site-1", keyword: "Costco", kind: "site" },
      { key: "item:item-1", keyword: "AirPods Pro", kind: "item" },
    ]);
  });
});
