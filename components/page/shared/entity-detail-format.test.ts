import { describe, expect, it } from "vitest";

import {
  formatPrice,
  formatRelativeDate,
  readAggregateCount,
  readAverageRating,
  readNumber,
  readObject,
  readPublishedState,
  readString,
} from "./entity-detail-format";

describe("entity-detail-format", () => {
  describe("readNumber", () => {
    it("returns numbers as-is", () => {
      expect(readNumber(42)).toBe(42);
      expect(readNumber(0)).toBe(0);
      expect(readNumber(-5)).toBe(-5);
      expect(readNumber(3.14)).toBe(3.14);
    });

    it("parses numeric strings", () => {
      expect(readNumber("42")).toBe(42);
      expect(readNumber("3.14")).toBe(3.14);
      expect(readNumber("-10")).toBe(-10);
      expect(readNumber("0")).toBe(0);
    });

    it("returns null for non-numeric values", () => {
      expect(readNumber("nope")).toBeNull();
      expect(readNumber(null)).toBeNull();
      expect(readNumber(undefined)).toBeNull();
      expect(readNumber({})).toBeNull();
      expect(readNumber([])).toBeNull();
      expect(readNumber("Infinity")).toBeNull();
    });

    it("returns NaN for NaN input since typeof NaN is 'number'", () => {
      expect(readNumber(NaN)).toBeNaN();
    });

    it("returns Infinity for Infinity input since typeof Infinity is 'number'", () => {
      expect(readNumber(Infinity)).toBe(Infinity);
    });

    it("returns 0 for empty string since Number('') is 0", () => {
      expect(readNumber("")).toBe(0);
    });
  });

  describe("readPublishedState", () => {
    it("returns false for explicit false-like values", () => {
      expect(readPublishedState({ published: false })).toBe(false);
      expect(readPublishedState({ published: 0 })).toBe(false);
      expect(readPublishedState({ published: "0" })).toBe(false);
      expect(readPublishedState({ published: "false" })).toBe(false);
      expect(readPublishedState({ published: "FALSE" })).toBe(false);
      expect(readPublishedState({ published: "  false  " })).toBe(false);
    });

    it("returns true for truthy or missing values", () => {
      expect(readPublishedState({ published: true })).toBe(true);
      expect(readPublishedState({ published: 1 })).toBe(true);
      expect(readPublishedState({ published: "yes" })).toBe(true);
      expect(readPublishedState({})).toBe(true);
      expect(readPublishedState(null)).toBe(true);
      expect(readPublishedState(undefined)).toBe(true);
    });
  });

  describe("readString", () => {
    it("returns the first matching non-empty string", () => {
      expect(readString({ title: "Hello", name: "World" }, ["title", "name"])).toBe("Hello");
      expect(readString({ title: "", name: "World" }, ["title", "name"])).toBe("World");
      expect(readString({ title: "  Hi  " }, ["title"])).toBe("Hi");
    });

    it("returns null when no key matches", () => {
      expect(readString(null, ["title"])).toBeNull();
      expect(readString({}, ["title"])).toBeNull();
      expect(readString({ title: "" }, ["title"])).toBeNull();
      expect(readString({ title: "   " }, ["title"])).toBeNull();
      expect(readString({ name: "Hello" }, ["title"])).toBeNull();
    });
  });

  describe("readObject", () => {
    it("returns object values", () => {
      expect(readObject({ nested: { key: "value" } }, "nested")).toEqual({ key: "value" });
    });

    it("returns null for non-object values", () => {
      expect(readObject(null, "key")).toBeNull();
      expect(readObject({}, "key")).toBeNull();
      expect(readObject({ key: "string" }, "key")).toBeNull();
      expect(readObject({ key: 42 }, "key")).toBeNull();
      expect(readObject({ key: null }, "key")).toBeNull();
    });
  });

  describe("readAverageRating", () => {
    it("reads and halves the average rating", () => {
      expect(readAverageRating({ _avg: { rating: 8 } })).toBe(4);
      expect(readAverageRating({ _avg: { rating: 7 } })).toBe(3.5);
      expect(readAverageRating({ _avg: { rating: 0 } })).toBe(0);
    });

    it("reads nested average rating with a key", () => {
      expect(readAverageRating({ stats: { _avg: { rating: 6 } } }, "stats")).toBe(3);
    });

    it("returns null when rating is missing", () => {
      expect(readAverageRating(null)).toBeNull();
      expect(readAverageRating({})).toBeNull();
      expect(readAverageRating({ _avg: {} })).toBeNull();
      expect(readAverageRating({}, "missing")).toBeNull();
    });
  });

  describe("readAggregateCount", () => {
    it("reads the _count value", () => {
      expect(readAggregateCount({ _count: 5 })).toBe(5);
      expect(readAggregateCount({ _count: 0 })).toBe(0);
    });

    it("reads nested count with a key", () => {
      expect(readAggregateCount({ ratings: { _count: 10 } }, "ratings")).toBe(10);
    });

    it("returns null when count is missing or invalid", () => {
      expect(readAggregateCount(null)).toBeNull();
      expect(readAggregateCount({})).toBeNull();
      expect(readAggregateCount({ _count: "not a number" })).toBeNull();
      expect(readAggregateCount({}, "missing")).toBeNull();
    });
  });

  describe("formatPrice", () => {
    it("formats whole dollar amounts without decimals", () => {
      expect(formatPrice(10)).toBe("$10");
      expect(formatPrice(0)).toBe("$0");
      expect(formatPrice(999)).toBe("$999");
    });

    it("formats decimal amounts with two decimal places", () => {
      expect(formatPrice(9.99)).toBe("$9.99");
      expect(formatPrice(10.5)).toBe("$10.50");
      expect(formatPrice(0.01)).toBe("$0.01");
    });

    it("returns null for non-number values", () => {
      expect(formatPrice("10")).toBeNull();
      expect(formatPrice(null)).toBeNull();
      expect(formatPrice(undefined)).toBeNull();
    });

    it("returns '$NaN' for NaN since typeof NaN is 'number'", () => {
      expect(formatPrice(NaN)).toBe("$NaN");
    });
  });

  describe("formatRelativeDate", () => {
    it("returns null for invalid inputs", () => {
      expect(formatRelativeDate(null)).toBeNull();
      expect(formatRelativeDate("not-a-date")).toBeNull();
      expect(formatRelativeDate("")).toBeNull();
    });

    it("formats a known date relative to now", () => {
      const past = new Date();
      past.setDate(past.getDate() - 5);
      const result = formatRelativeDate(past.toISOString());
      expect(result).not.toBeNull();
      expect(result).toContain("day");
    });
  });
});