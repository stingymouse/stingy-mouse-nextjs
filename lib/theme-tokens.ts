export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 20-color StingyMouse Palette anchored in the icon light-green (#4daeaf / #5ebcba):
 * - 11-step light aqua-mint green tonal ramp (brand50 .. brand950)
 * - 5 clean neutral surfaces & inks (neutral50 .. neutral900) so cards & headers stay crisp
 * - 4 harmonized semantic & visualization accents (emerald, ocean, amber, coral)
 */
export const STINGYMOUSE_PALETTE = {
  // 11-step light-green brand ramp (anchored in StingyMouse icon greens #4daeaf / #5ebcba)
  brand50: "#f1fcf9",
  brand100: "#d4f6ec",
  brand200: "#a6ebda",
  brand300: "#72dcc5",
  brand400: "#5ebcba",
  brand500: "#4daeaf",
  brand600: "#1f8f84",
  brand700: "#147269",
  brand800: "#0f5953",
  brand900: "#0c3f3b",
  brand950: "#072422",

  // 5 clean crisp neutrals (avoiding green-washed walls)
  neutral50: "#f7faf9",
  neutral100: "#eef3f2",
  neutral200: "#d8e3e1",
  neutral500: "#526466",
  neutral900: "#111c1e",

  // 4 harmonized semantic & visualization accents (WCAG AA >= 4.9:1 on white)
  accentEmerald: "#15803d",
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
