import { describe, expect, it } from "vitest";

import { cn, normalizeHttpHref, toSafeHttpUrl } from "./utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("handles conditional classes", () => {
    expect(cn("foo", false && "bar")).toBe("foo");
    expect(cn("foo", true && "bar")).toBe("foo bar");
  });

  it("deduplicates conflicting Tailwind classes", () => {
    expect(cn("p-4", "p-6")).toBe("p-6");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("handles arrays and nested inputs", () => {
    expect(cn(["foo", "bar"])).toBe("foo bar");
    expect(cn(["foo", ["bar", "baz"]])).toBe("foo bar baz");
  });

  it("handles empty and undefined inputs", () => {
    expect(cn()).toBe("");
    expect(cn("")).toBe("");
    expect(cn(null, undefined, "foo")).toBe("foo");
  });

  it("merges Tailwind utility conflicts correctly", () => {
    expect(cn("bg-red-500", "bg-blue-500")).toBe("bg-blue-500");
    expect(cn("mt-2", "mt-4")).toBe("mt-4");
    expect(cn("rounded-sm", "rounded-lg")).toBe("rounded-lg");
  });
});

describe("toSafeHttpUrl", () => {
  it("accepts valid http and https URLs", () => {
    expect(toSafeHttpUrl("https://example.com/deal")).toBe("https://example.com/deal");
    expect(toSafeHttpUrl("  http://example.com:8080/path?a=1  ")).toBe(
      "http://example.com:8080/path?a=1",
    );
  });

  it("rejects non-http protocols, empty strings, and malformed values", () => {
    expect(toSafeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(toSafeHttpUrl("vbscript:msgbox(1)")).toBeNull();
    expect(toSafeHttpUrl("ftp://files.example.com")).toBeNull();
    expect(toSafeHttpUrl("not a url")).toBeNull();
    expect(toSafeHttpUrl("   ")).toBeNull();
    expect(toSafeHttpUrl(null)).toBeNull();
    expect(toSafeHttpUrl(123)).toBeNull();
  });
});

describe("normalizeHttpHref", () => {
  it("normalizes bare domains and protocol-relative URLs while blocking unsafe schemes", () => {
    expect(normalizeHttpHref("example.com")).toBe("https://example.com");
    expect(normalizeHttpHref("//cdn.example.com/shop")).toBe("https://cdn.example.com/shop");
    expect(normalizeHttpHref("http://shop.example.com")).toBe("http://shop.example.com");
    expect(normalizeHttpHref("https://shop.example.com")).toBe("https://shop.example.com");
    expect(normalizeHttpHref("javascript:alert(1)")).toBeNull();
    expect(normalizeHttpHref("data:text/html,hi")).toBeNull();
    expect(normalizeHttpHref("   ")).toBeNull();
    expect(normalizeHttpHref(undefined)).toBeNull();
  });
});