import { describe, expect, it } from "vitest";

import {
  REACTION_PALETTE,
  REACTION_POPULAR,
  applyEmojiReaction,
  formatExactDateTime,
  formatRelativeTime,
  resolveEntryReactions,
} from "./discussion-reactions";

describe("resolveEntryReactions", () => {
  it("prefers backend reactions and drops zero-count groups", () => {
    expect(
      resolveEntryReactions({
        reactions: [
          { emoji: "🎉", count: 2, mine: true },
          { emoji: "👍", count: 0 },
        ],
      }),
    ).toEqual([{ emoji: "🎉", count: 2, mine: true }]);
  });

  it("derives chips from legacy like/dislike fields", () => {
    expect(
      resolveEntryReactions({ likes: 3, dislikes: 1, liking: true, disliking: false }),
    ).toEqual([
      { emoji: "👍", count: 3, mine: true },
      { emoji: "👎", count: 1, mine: false },
    ]);
  });

  it("renders nothing when nobody reacted", () => {
    expect(resolveEntryReactions({ likes: 0, dislikes: 0 })).toEqual([]);
    expect(resolveEntryReactions({})).toEqual([]);
  });
});

describe("applyEmojiReaction", () => {
  it("adds a new emoji chip marked as mine", () => {
    expect(applyEmojiReaction([], "🎉")).toEqual([
      { emoji: "🎉", count: 1, mine: true },
    ]);
  });

  it("increments someone else's emoji (the me-too case)", () => {
    expect(
      applyEmojiReaction([{ emoji: "👍", count: 2 }], "👍"),
    ).toEqual([{ emoji: "👍", count: 3, mine: true }]);
  });

  it("removes the chip when re-clicking my own emoji", () => {
    expect(
      applyEmojiReaction(
        [
          { emoji: "👍", count: 1, mine: true },
          { emoji: "👎", count: 4 },
        ],
        "👍",
      ),
    ).toEqual([{ emoji: "👎", count: 4 }]);
  });

  it("allows reacting with multiple distinct emojis on the same entry", () => {
    expect(
      applyEmojiReaction(
        [
          { emoji: "👍", count: 1, mine: true },
          { emoji: "❤️", count: 2 },
        ],
        "❤️",
      ),
    ).toEqual([
      { emoji: "👍", count: 1, mine: true },
      { emoji: "❤️", count: 3, mine: true },
    ]);
  });

  it("keeps the palette ordered with the popular row first and no duplicates", () => {
    expect(REACTION_PALETTE.slice(0, REACTION_POPULAR.length)).toEqual([...REACTION_POPULAR]);
    expect(new Set(REACTION_PALETTE).size).toBe(REACTION_PALETTE.length);
  });
});

describe("timestamp formatters", () => {
  it("formats recent timestamps relatively and older ones as short dates", () => {
    const now = Date.parse("2026-06-15T12:00:00.000Z");
    expect(formatRelativeTime("2026-06-15T10:00:00.000Z", "en", now)).toMatch(/2.*hr|2.*h/i);
    expect(formatRelativeTime("2026-01-10T10:00:00.000Z", "en", now)).toContain("Jan");
    expect(formatRelativeTime("invalid-date", "en", now)).toBeNull();
    expect(formatExactDateTime("2026-06-15T10:00:00.000Z", "en")).toContain("2026");
    expect(formatExactDateTime(null, "en")).toBeNull();
  });
});
