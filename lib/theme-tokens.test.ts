import { describe, expect, it } from "vitest";

import {
  CHART_COLOR_SEQUENCE,
  STINGYMOUSE_GRADIENTS,
  STINGYMOUSE_PALETTE,
  STINGYMOUSE_RADIUS,
  normalizeThemePreference,
  resolveTheme,
} from "./theme-tokens";

describe("theme-tokens", () => {
  it("defines a 20-color light-green palette anchored in StingyMouse icon seafoam greens", () => {
    expect(Object.keys(STINGYMOUSE_PALETTE)).toHaveLength(20);
    expect(STINGYMOUSE_PALETTE.brand400).toBe("#5ebcba");
    expect(STINGYMOUSE_PALETTE.brand450).toBe("#4daeaf");
    expect(STINGYMOUSE_PALETTE.brand500).toBe("#33c3a5");
    expect(CHART_COLOR_SEQUENCE.length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(STINGYMOUSE_GRADIENTS).length).toBeGreaterThanOrEqual(8);
    for (const gradient of Object.values(STINGYMOUSE_GRADIENTS)) {
      expect(gradient).toContain("linear-gradient(");
    }
  });

  it("uses a restrained unified border-radius scale", () => {
    expect(STINGYMOUSE_RADIUS.sm).toBeLessThanOrEqual(4);
    expect(STINGYMOUSE_RADIUS.md).toBeLessThanOrEqual(6);
    expect(STINGYMOUSE_RADIUS.lg).toBeLessThanOrEqual(8);
  });

  it("normalizes and resolves light, dark, and system themes", () => {
    expect(normalizeThemePreference("light")).toBe("light");
    expect(normalizeThemePreference("dark")).toBe("dark");
    expect(normalizeThemePreference("system")).toBe("system");
    expect(normalizeThemePreference("other")).toBeNull();

    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});
