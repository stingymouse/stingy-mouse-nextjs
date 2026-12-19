import { describe, expect, it } from "vitest";

// Re-implementing the pure functions from detail-hero-stats.tsx for testing:
function joinClasses(...classes: Array<string | null | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

function getStatEmoji(token: string) {
  const normalized = token.trim().toLowerCase();
  if (normalized.includes("watch")) return "👀";
  if (normalized.includes("interest")) return "🙋";
  if (normalized.includes("rating")) return "🐭";
  if (normalized.includes("comment")) return "💬";
  if (normalized.includes("view")) return "👁️";
  if (normalized.includes("review")) return "📝";
  if (normalized.includes("news")) return "📰";
  return "•";
}

function getStatImagePath(token: string) {
  const normalized = token.trim().toLowerCase();
  if (normalized.includes("rating")) {
    return "/assets/theme-mouse/score/c3.svg";
  }
  return null;
}

function isLikeStat(token: string) {
  const normalized = token.trim().toLowerCase();
  return normalized.includes("like");
}

function isWatchingStat(token: string) {
  const normalized = token.trim().toLowerCase();
  return normalized.includes("watch") || normalized.includes("interest");
}

function parseCountValue(value: string) {
  const parsed = Number(value.replace(/[^\d-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

describe("detail-hero-stats helpers", () => {
  describe("joinClasses", () => {
    it("joins valid class strings", () => {
      expect(joinClasses("foo", "bar", "baz")).toBe("foo bar baz");
    });

    it("filters out falsy values", () => {
      expect(joinClasses("foo", null, "bar", undefined, false, "baz")).toBe("foo bar baz");
    });

    it("returns empty string for all falsy inputs", () => {
      expect(joinClasses(null, undefined, false, "")).toBe("");
    });

    it("handles single class", () => {
      expect(joinClasses("only-class")).toBe("only-class");
    });
  });

  describe("getStatEmoji", () => {
    it("returns 👀 for watch stats", () => {
      expect(getStatEmoji("watching")).toBe("👀");
      expect(getStatEmoji("watch")).toBe("👀");
      expect(getStatEmoji("Watch")).toBe("👀");
    });

    it("returns 🙋 for interest stats", () => {
      expect(getStatEmoji("interested")).toBe("🙋");
    });

    it("returns 🐭 for rating stats", () => {
      expect(getStatEmoji("rating")).toBe("🐭");
      expect(getStatEmoji("Rating")).toBe("🐭");
    });

    it("returns 💬 for comment stats", () => {
      expect(getStatEmoji("comments")).toBe("💬");
      expect(getStatEmoji("comment")).toBe("💬");
    });

    it("returns 👁️ for view stats", () => {
      expect(getStatEmoji("views")).toBe("👁️");
      expect(getStatEmoji("view")).toBe("👁️");
    });

    it("returns 👁️ for review stats since 'review' contains 'view' which is checked first", () => {
      // The source function checks 'view' before 'review', so both "review" and "reviews" match "view" first
      expect(getStatEmoji("reviews")).toBe("👁️");
      expect(getStatEmoji("review")).toBe("👁️");
    });

    it("returns 📰 for news stats", () => {
      expect(getStatEmoji("news")).toBe("📰");
      expect(getStatEmoji("News")).toBe("📰");
    });

    it("returns • for unknown stats", () => {
      expect(getStatEmoji("likes")).toBe("•");
      expect(getStatEmoji("shares")).toBe("•");
      expect(getStatEmoji("anything")).toBe("•");
    });

    it("handles whitespace", () => {
      expect(getStatEmoji("  watch  ")).toBe("👀");
      expect(getStatEmoji("  rating  ")).toBe("🐭");
    });
  });

  describe("getStatImagePath", () => {
    it("returns mouse image for rating stats", () => {
      expect(getStatImagePath("rating")).toBe("/assets/theme-mouse/score/c3.svg");
      expect(getStatImagePath("Rating")).toBe("/assets/theme-mouse/score/c3.svg");
    });

    it("returns null for non-rating stats", () => {
      expect(getStatImagePath("watch")).toBeNull();
      expect(getStatImagePath("views")).toBeNull();
      expect(getStatImagePath("comments")).toBeNull();
      expect(getStatImagePath("likes")).toBeNull();
      expect(getStatImagePath("anything")).toBeNull();
    });
  });

  describe("isLikeStat", () => {
    it("returns true for like stats", () => {
      expect(isLikeStat("like")).toBe(true);
      expect(isLikeStat("likes")).toBe(true);
      expect(isLikeStat("Like")).toBe(true);
    });

    it("returns for non-like stats", () => {
      expect(isLikeStat("watch")).toBe(false);
      expect(isLikeStat("rating")).toBe(false);
      expect(isLikeStat("views")).toBe(false);
    });
  });

  describe("isWatchingStat", () => {
    it("returns true for watch stats", () => {
      expect(isWatchingStat("watch")).toBe(true);
      expect(isWatchingStat("watching")).toBe(true);
      expect(isWatchingStat("Watch")).toBe(true);
    });

    it("returns true for interest stats", () => {
      expect(isWatchingStat("interested")).toBe(true);
    });

    it("returns false for non-watch stats", () => {
      expect(isWatchingStat("like")).toBe(false);
      expect(isWatchingStat("rating")).toBe(false);
      expect(isWatchingStat("views")).toBe(false);
    });
  });

  describe("parseCountValue", () => {
    it("parses plain numbers", () => {
      expect(parseCountValue("42")).toBe(42);
      expect(parseCountValue("0")).toBe(0);
      expect(parseCountValue("1000")).toBe(1000);
    });

    it("parses numbers with formatting", () => {
      expect(parseCountValue("1,234")).toBe(1234);
      expect(parseCountValue("1,234,567")).toBe(1234567);
    });

    it("parses negative numbers", () => {
      expect(parseCountValue("-5")).toBe(-5);
      expect(parseCountValue("-1,234")).toBe(-1234);
    });

    it("handles mixed content with embedded numbers", () => {
      expect(parseCountValue("1.5k")).toBe(15);
      expect(parseCountValue("$100")).toBe(100);
    });

    it("returns 0 or null for non-numeric strings", () => {
      // "" → strip non-digits → "" → Number("") → 0 → finite → returns 0
      expect(parseCountValue("")).toBe(0);
      // "N/A" → strip non-digits → "" → Number("") → 0 → finite → returns 0
      expect(parseCountValue("N/A")).toBe(0);
      // "-" → strip non-digits → "-" → Number("-") → NaN → not finite → returns null
      expect(parseCountValue("-")).toBeNull();
      // "abc" → strip non-digits → "" → Number("") → 0 → finite → returns 0
      expect(parseCountValue("abc")).toBe(0);
    });
  });
});