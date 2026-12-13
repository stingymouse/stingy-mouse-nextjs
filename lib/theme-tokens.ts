export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 20-color StingyMouse palette anchored in the signature brand teal-green (#00b3b3):
 * - 11-step brand green-teal tonal ramp (brand50 .. brand950)
 * - 5 harmonized porcelain-teal & obsidian-pine neutrals (neutral50 .. neutral900)
 * - 4 harmonized semantic & visualization accents (emerald, ocean, amber, coral)
 */
export const STINGYMOUSE_PALETTE = {
  // Brand tonal ramp (anchored in #00b3b3)
  brand50: "#f0fdfa",
  brand100: "#ccf6f3",
  brand200: "#99ebe6",
  brand300: "#5cd9d4",
  brand400: "#2dd4bf",
  brand500: "#00b3b3",
  brand600: "#006e72",
  brand700: "#04595d",
  brand800: "#0b4f54",
  brand900: "#0b3b40",
  brand950: "#052326",

  // Harmonized cool-teal neutrals
  neutral50: "#f6fafa",
  neutral100: "#ebf3f3",
  neutral200: "#d5e4e5",
  neutral500: "#4b656b",
  neutral900: "#0b1e22",

  // Harmonized semantic & chart accents (WCAG AA >= 5.0:1 on white)
  accentEmerald: "#047857",
  accentOcean: "#0369a1",
  accentAmber: "#b45309",
  accentCoral: "#b91c1c",
} as const;

export const STINGYMOUSE_RADIUS = {
  xs: 3,
  sm: 4,
  md: 6,
  lg: 8,
  pill: 9999,
} as const;

export const CHART_COLOR_SEQUENCE = [
  STINGYMOUSE_PALETTE.brand500,
  STINGYMOUSE_PALETTE.accentEmerald,
  STINGYMOUSE_PALETTE.accentOcean,
  STINGYMOUSE_PALETTE.accentAmber,
  STINGYMOUSE_PALETTE.brand700,
  STINGYMOUSE_PALETTE.accentCoral,
  STINGYMOUSE_PALETTE.brand400,
  STINGYMOUSE_PALETTE.brand800,
] as const;

export function normalizeThemePreference(
  value: string | null | undefined,
): ThemePreference | null {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }

  return null;
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "dark") {
    return "dark";
  }

  if (preference === "light") {
    return "light";
  }

  return systemPrefersDark ? "dark" : "light";
}

export function readStoredTheme(): ThemePreference | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return normalizeThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistTheme(preference: ThemePreference, resolved: ResolvedTheme) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // ignore storage errors
  }

  document.documentElement.dataset.theme = resolved;
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
  document.cookie = `${THEME_COOKIE_KEY}=${encodeURIComponent(preference)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/**
 * Inline script executed before hydration to resolve system/stored theme with zero flash.
 */
export const THEME_INIT_SCRIPT = `
(function(){
  try {
    var key = "${THEME_STORAGE_KEY}";
    var stored = window.localStorage.getItem(key);
    var pref = (stored === "light" || stored === "dark" || stored === "system")
      ? stored
      : (document.documentElement.dataset.themePref || "system");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var resolved = pref === "dark" ? "dark" : pref === "light" ? "light" : (prefersDark ? "dark" : "light");
    document.documentElement.dataset.theme = resolved;
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {}
})();
`;
