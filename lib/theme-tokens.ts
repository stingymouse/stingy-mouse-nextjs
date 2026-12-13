export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 20-color StingyMouse palette anchored in the signature brand teal-green (#00b3b3):
 * - 11-step brand tonal ramp (brand50 .. brand950)
 * - 5 cool teal-tinted neutrals (neutral50 .. neutral900)
 * - 4 harmonized semantic & visualization accents (emerald, amber, coral, indigo)
 */
export const STINGYMOUSE_PALETTE = {
  // Brand tonal ramp (derived from #00b3b3)
  brand50: "#effcfc",
  brand100: "#d4f6f5",
  brand200: "#aaeaea",
  brand300: "#72dada",
  brand400: "#33c5c5",
  brand500: "#00b3b3",
  brand600: "#008f94",
  brand700: "#057278",
  brand800: "#0a5a61",
  brand900: "#0d474d",
  brand950: "#05282c",

  // Harmonized cool neutrals
  neutral50: "#f7fbfb",
  neutral100: "#edf5f5",
  neutral200: "#d6e5e6",
  neutral500: "#5d7378",
  neutral900: "#0c1f24",

  // Semantic & analytics accents
  accentEmerald: "#10b981",
  accentAmber: "#f59e0b",
  accentCoral: "#ef4444",
  accentIndigo: "#4f46e5",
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
  STINGYMOUSE_PALETTE.accentIndigo,
  STINGYMOUSE_PALETTE.accentAmber,
  STINGYMOUSE_PALETTE.accentEmerald,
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
