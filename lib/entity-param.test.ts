import { describe, expect, it } from "vitest";

import { isSafeEntityParam } from "./entity-param";

describe("isSafeEntityParam", () => {
  it("accepts UUIDs and alphanumeric/hyphen/underscore identifiers", () => {
    expect(isSafeEntityParam("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isSafeEntityParam("item-1")).toBe(true);
    expect(isSafeEntityParam("user_42")).toBe(true);
  });

  it("rejects traversal sequences, slashes, query strings, and empty values", () => {
    expect(isSafeEntityParam("")).toBe(false);
    expect(isSafeEntityParam(null)).toBe(false);
    expect(isSafeEntityParam(undefined)).toBe(false);
    expect(isSafeEntityParam("../admin")).toBe(false);
    expect(isSafeEntityParam("foo/bar")).toBe(false);
    expect(isSafeEntityParam("foo?bar=1")).toBe(false);
    expect(isSafeEntityParam("foo#hash")).toBe(false);
    expect(isSafeEntityParam("foo bar")).toBe(false);
    expect(isSafeEntityParam("a".repeat(65))).toBe(false);
  });
});
