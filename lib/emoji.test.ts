import { describe, expect, it } from "vitest";

import {
  EMOJI_CATEGORIES,
  expandEmojiShortcodes,
  findEmojiByName,
  searchEmojis,
} from "@/lib/emoji";

describe("emoji catalog", () => {
  it("has unique shortcode names across categories", () => {
    const names = EMOJI_CATEGORIES.flatMap((category) =>
      category.emojis.map((emoji) => emoji.name),
    );
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(40);
  });
});

describe("findEmojiByName", () => {
  it("finds emoji case-insensitively and trims input", () => {
    expect(findEmojiByName(" Thumbs-Up ")?.char).toBe("👍");
    expect(findEmojiByName("unknown-emoji")).toBeNull();
  });
});

describe("searchEmojis", () => {
  it("returns all categories for an empty query", () => {
    expect(searchEmojis("  ")).toEqual(EMOJI_CATEGORIES);
  });

  it("matches names and keywords and drops empty categories", () => {
    const byName = searchEmojis("thumbs");
    expect(byName).toHaveLength(1);
    expect(byName[0].emojis.map((emoji) => emoji.name)).toContain("thumbs-up");

    const byKeyword = searchEmojis("shipping");
    expect(byKeyword[0].emojis.map((emoji) => emoji.name)).toContain("package");

    expect(searchEmojis("zzzzz")).toHaveLength(0);
  });
});

describe("expandEmojiShortcodes", () => {
  it("expands known shortcodes and keeps unknown ones untouched", () => {
    expect(expandEmojiShortcodes("Nice :thumbs-up: really :fire:")).toBe(
      "Nice 👍 really 🔥",
    );
    expect(expandEmojiShortcodes("hello :not-an-emoji: world")).toBe(
      "hello :not-an-emoji: world",
    );
  });

  it("short-circuits text without colons and expands repeats", () => {
    expect(expandEmojiShortcodes("plain text")).toBe("plain text");
    expect(expandEmojiShortcodes(":heart::heart:")).toBe("❤️❤️");
  });
});