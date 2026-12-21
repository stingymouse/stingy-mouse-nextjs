export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 20-color StingyMouse Light-Green & Seafoam-Mint Palette:
 * Anchored directly in the bespoke StingyMouse icon greens (#5ebcba vote /
 * #4daeaf score icons) and legacy seafoam-mint identity, expanded into:
 * - 12-step luminous light-green & seafoam-mint tonal ramp (brand50 .. brand900)
 * - 4 mint-tinted architectural neutrals (neutral50 .. neutral900)
 * - 4 botanical semantic & visualization accents (emerald, ocean, amber, coral)
 */
export const STINGYMOUSE_PALETTE = {
  // 12-step luminous light-green & seafoam-mint tonal ramp
  brand50: "#f2fcf8",
  brand100: "#dcf7ec",
  brand150: "#c0f0de",
  brand200: "#98e4ca",
  brand300: "#6cd6b6",
  brand400: "#5ebcba", // StingyMouse vote icon seafoam green
  brand450: "#4daeaf", // StingyMouse 15-icon score mint green
  brand500: "#28b596", // Core vibrant mint-jade brand green
  brand600: "#15947a", // Rich meadow jade
  brand700: "#0e7562", // WCAG AA (>= 5.5:1 on white) primary & link green
  brand800: "#0b5b4d", // WCAG AAA (>= 8.1:1 on white) forest jade
  brand900: "#083e35", // Deep pine anchor

  // 4 mint-harmonized architectural neutrals
  neutral50: "#f5fcf9",
  neutral200: "#c8e4da",
  neutral500: "#42635b",
  neutral900: "#0b231e",

  // 4 botanical semantic & visualization accents (WCAG AA >= 4.9:1 on white)
  accentEmerald: "#217a3c",
  accentOcean: "#0b7285",
  accentAmber: "#a85d00",
  accentCoral: "#be2424",
} as const;

export const STINGYMOUSE_GRADIENTS = {
  headerLight:
    "linear-gradient(108deg, #0b5e4f 0%, #107865 50%, #158474 100%)",
  headerDark:
    "linear-gradient(108deg, #072620 0%, #0b3a31 52%, #0e473d 100%)",
  primaryLight:
    "linear-gradient(135deg, #0c6957 0%, #107a66 54%, #148573 100%)",
  primaryDark:
    "linear-gradient(135deg, #6cd6b6 0%, #5ebcba 54%, #4daeaf 100%)",
  heroLight:
    "linear-gradient(135deg, #ffffff 0%, #eafaf3 52%, #dcf7ec 100%)",
  heroDark:
    "linear-gradient(135deg, #0e2c26 0%, #091e1a 56%, #0f322c 100%)",
  footerLight:
    "linear-gradient(125deg, #083e35 0%, #0d5e50 50%, #137667 100%)",
  footerDark:
    "linear-gradient(125deg, #051c18 0%, #092d26 52%, #0c3b33 100%)",
  shimmer:
    "linear-gradient(90deg, #98e4ca 0%, #6cd6b6 32%, #4daeaf 68%, #28b596 100%)",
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
  STINGYMOUSE_PALETTE.brand450,
  STINGYMOUSE_PALETTE.accentEmerald,
  STINGYMOUSE_PALETTE.accentOcean,
  STINGYMOUSE_PALETTE.accentAmber,
  STINGYMOUSE_PALETTE.brand700,
  STINGYMOUSE_PALETTE.accentCoral,
  STINGYMOUSE_PALETTE.brand300,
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
