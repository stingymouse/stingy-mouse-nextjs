import { describe, expect, it } from "vitest";

import { cn } from "./utils";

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