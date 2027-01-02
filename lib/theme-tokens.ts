export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 10-color StingyMouse Palette anchored in the single icon light-green (#4daeaf):
 * - 5-step light-green tonal ramp derived from #4daeaf (brand100 .. brand900)
 * - 3 clean neutrals (neutral50, neutral200, neutral900) so surfaces stay crisp
 * - 2 functional status accents (accentAmber, accentCoral)
 */
export const STINGYMOUSE_PALETTE = {
  // 5-step light-green tonal ramp anchored in #4daeaf
  brand100: "#e6f6f5",
  brand300: "#8cd2d2",
  brand500: "#4daeaf", // Single StingyMouse icon light-green anchor
  brand700: "#1f7374", // WCAG AA (5.6:1 on white) primary & link green
  brand900: "#0c2f31", // Deep green anchor & dark-mode primary contrast

  // 3 clean neutrals
  neutral50: "#f7faf9",
  neutral200: "#d8e4e3",
  neutral900: "#111e20",

  // 2 functional status accents (WCAG AA >= 5.0:1 on white)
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
  STINGYMOUSE_PALETTE.brand700,
  STINGYMOUSE_PALETTE.accentAmber,
  STINGYMOUSE_PALETTE.brand300,
  STINGYMOUSE_PALETTE.accentCoral,
  STINGYMOUSE_PALETTE.brand900,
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

export function applyThemeToDocument(resolved: ResolvedTheme) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.dataset.theme = resolved;
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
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

  applyThemeToDocument(resolved);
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
