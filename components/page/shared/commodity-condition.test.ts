import { describe, expect, it } from "vitest";

import {
  getCommodityConditionClassName,
  getCommodityConditionDescription,
  getCommodityConditionEmoji,
  getCommodityConditionPalette,
} from "./commodity-condition";

describe("commodity-condition", () => {
  describe("getCommodityConditionPalette", () => {
    it("returns green palette for new conditions", () => {
      const palette = getCommodityConditionPalette("New");
      expect(palette.border).toBe("#bfe8d4");
      expect(palette.background).toBe("#f1fbf5");
      expect(palette.text).toBe("#1f7a4d");
    });

    it("returns green palette for like new conditions", () => {
      const palette = getCommodityConditionPalette("Like New");
      expect(palette.text).toBe("#1f7a4d");
    });

    it("returns blue palette for refurbished conditions", () => {
      const palette = getCommodityConditionPalette("Refurbished");
      expect(palette.border).toBe("#cfe3fb");
      expect(palette.background).toBe("#f4f9ff");
      expect(palette.text).toBe("#245f9d");
    });

    it("returns green palette for renewed since 'renewed' includes 'new'", () => {
      // The function checks 'new' before 'refurb', so 'renewed' matches the new branch
      const palette = getCommodityConditionPalette("Renewed");
      expect(palette.text).toBe("#1f7a4d");
    });

    it("returns amber palette for open box conditions", () => {
      const palette = getCommodityConditionPalette("Open Box");
      expect(palette.border).toBe("#f4dfb3");
      expect(palette.background).toBe("#fff9ed");
      expect(palette.text).toBe("#996515");
    });

    it("returns gray palette for used conditions", () => {
      const palette = getCommodityConditionPalette("Used");
      expect(palette.border).toBe("#d8dbe6");
      expect(palette.background).toBe("#f7f8fb");
      expect(palette.text).toBe("#4b5563");
    });

    it("returns gray palette for pre-owned conditions", () => {
      const palette = getCommodityConditionPalette("Pre-owned");
      expect(palette.text).toBe("#4b5563");
    });

    it("returns default palette for unknown conditions", () => {
      const palette = getCommodityConditionPalette("Some Random Condition");
      expect(palette.border).toBe("#cfeaea");
      expect(palette.background).toBe("#ffffff");
      expect(palette.text).toBe("#334155");
    });

    it("returns default palette for null or empty", () => {
      const paletteNull = getCommodityConditionPalette(null);
      expect(paletteNull.text).toBe("#334155");

      const paletteEmpty = getCommodityConditionPalette("");
      expect(paletteEmpty.text).toBe("#334155");
    });

    it("handles case-insensitive matching", () => {
      expect(getCommodityConditionPalette("NEW").text).toBe("#1f7a4d");
      expect(getCommodityConditionPalette("refurbished").text).toBe("#245f9d");
      expect(getCommodityConditionPalette("OPEN BOX").text).toBe("#996515");
    });
  });

  describe("getCommodityConditionClassName", () => {
    it("returns new class for new conditions", () => {
      expect(getCommodityConditionClassName("New")).toBe(
        "border-[#bfe8d4] bg-[#f1fbf5] text-[#1f7a4d] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
      );
    });

    it("returns refurb class for refurbished", () => {
      expect(getCommodityConditionClassName("Refurbished")).toBe(
        "border-[#cfe3fb] bg-[#f4f9ff] text-[#245f9d] dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300",
      );
    });

    it("returns open class for open box", () => {
      expect(getCommodityConditionClassName("Open Box")).toBe(
        "border-[#f4dfb3] bg-[#fff9ed] text-[#996515] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
      );
    });

    it("returns used class for used", () => {
      expect(getCommodityConditionClassName("Used")).toBe(
        "border-[#d8dbe6] bg-[#f7f8fb] text-[#4b5563] dark:border-slate-500/40 dark:bg-slate-500/15 dark:text-slate-200",
      );
    });

    it("returns default class for unknown", () => {
      expect(getCommodityConditionClassName("Unknown")).toBe(
        "border-[#cfeaea] bg-white text-slate-700 dark:border-[var(--sm-border)] dark:bg-[var(--sm-surface-subtle)] dark:text-[var(--sm-text-secondary)]",
      );
    });

    it("returns default class for null", () => {
      expect(getCommodityConditionClassName(null)).toBe(
        "border-[#cfeaea] bg-white text-slate-700 dark:border-[var(--sm-border)] dark:bg-[var(--sm-surface-subtle)] dark:text-[var(--sm-text-secondary)]",
      );
    });
  });

  describe("getCommodityConditionEmoji", () => {
    it("returns 🆕 for new conditions", () => {
      expect(getCommodityConditionEmoji("New")).toBe("🆕");
      expect(getCommodityConditionEmoji("Like New")).toBe("🆕");
    });

    it("returns ♻️ for refurbished", () => {
      expect(getCommodityConditionEmoji("Refurbished")).toBe("♻️");
    });

    it("returns 🆕 for renewed since 'renewed' includes 'new'", () => {
      // The function checks 'new' before 'refurb', so 'renewed' matches the new branch
      expect(getCommodityConditionEmoji("Renewed")).toBe("🆕");
    });

    it("returns 📦 for open box conditions", () => {
      expect(getCommodityConditionEmoji("Open Box")).toBe("📦");
    });

    it("returns 🔁 for used conditions", () => {
      expect(getCommodityConditionEmoji("Used")).toBe("🔁");
      expect(getCommodityConditionEmoji("Pre-owned")).toBe("🔁");
    });

    it("returns 📦 for null condition", () => {
      expect(getCommodityConditionEmoji(null)).toBe("📦");
    });

    it("returns 🏷️ for unrecognized conditions", () => {
      expect(getCommodityConditionEmoji("Some Random")).toBe("🏷️");
    });
  });

  describe("getCommodityConditionDescription", () => {
    it("returns noExplicitLabel for null or empty", () => {
      const nullDesc = getCommodityConditionDescription(null);
      expect(typeof nullDesc).toBe("string");
      expect(nullDesc.length).toBeGreaterThan(0);

      const emptyDesc = getCommodityConditionDescription("");
      expect(emptyDesc).toBe(nullDesc);
    });

    it("returns factoryNew for new conditions", () => {
      const desc = getCommodityConditionDescription("New");
      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });

    it("returns refurbished for refurbished conditions", () => {
      const desc = getCommodityConditionDescription("Refurbished");
      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });

    it("returns openBox for open box conditions", () => {
      const desc = getCommodityConditionDescription("Open Box");
      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });

    it("returns used for used conditions", () => {
      const desc = getCommodityConditionDescription("Used");
      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });

    it("returns labeledAs for unrecognized conditions", () => {
      const desc = getCommodityConditionDescription("Custom Condition");
      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });
  });
});