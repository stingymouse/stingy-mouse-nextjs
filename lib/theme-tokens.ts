export const THEME_STORAGE_KEY = "stingymouse.theme";
export const THEME_COOKIE_KEY = "stingymouse.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/**
 * 20-color StingyMouse Light-Green & Seafoam-Mint Palette:
 * Anchored directly in the bespoke StingyMouse icon greens (#5ebcba vote /
 * #4daeaf score icons) and legacy light-green identity, expanded into:
 * - 12-step bright, airy seafoam-mint to jade tonal ramp (brand50 .. brand900)
 * - 4 mint-tinted architectural neutrals (neutral50 .. neutral900)
 * - 4 botanical semantic & visualization accents (emerald, ocean, amber, coral)
 */
export const STINGYMOUSE_PALETTE = {
  // 12-step bright light-green & seafoam-mint tonal ramp
  brand50: "#f3fdf9",
  brand100: "#def9ef",
  brand150: "#c4f4e4",
  brand200: "#9eead3",
  brand300: "#7ee4ca",
  brand400: "#5ebcba", // StingyMouse vote icon seafoam green
  brand450: "#4daeaf", // StingyMouse 15-icon score mint green
  brand500: "#33c3a5", // Bright core mint-jade green
  brand600: "#1da68b", // Luminous meadow jade
  brand700: "#117f6c", // WCAG AA (>= 4.9:1 on white) link & active text green
  brand800: "#0d6253", // Deep jade accent
  brand900: "#09463c", // Pine anchor

  // 4 mint-harmonized architectural neutrals
  neutral50: "#f4fcf9",
  neutral200: "#bfe5d8",
  neutral500: "#3b635b",
  neutral900: "#072b25",

  // 4 botanical semantic & visualization accents (WCAG AA >= 4.9:1 on white)
  accentEmerald: "#217a3c",
  accentOcean: "#0b7285",
  accentAmber: "#a85d00",
  accentCoral: "#be2424",
} as const;

export const STINGYMOUSE_GRADIENTS = {
  headerLight:
    "linear-gradient(108deg, #8fe8d0 0%, #63d8be 52%, #4ec2bc 100%)",
  headerDark:
    "linear-gradient(108deg, #174941 0%, #1d5c52 52%, #226b62 100%)",
  primaryLight:
    "linear-gradient(135deg, #7ee4ca 0%, #56d1bc 54%, #45bfba 100%)",
  primaryDark:
    "linear-gradient(135deg, #8fe8d0 0%, #63d8be 54%, #4ec2bc 100%)",
  heroLight:
    "linear-gradient(135deg, #ffffff 0%, #e4faf2 52%, #ccf5e8 100%)",
  heroDark:
    "linear-gradient(135deg, #1b4a42 0%, #153933 56%, #1f554c 100%)",
  footerLight:
    "linear-gradient(125deg, #85e5cc 0%, #5ed3bc 52%, #4bc1bc 100%)",
  footerDark:
    "linear-gradient(125deg, #15423b 0%, #1b564d 52%, #21665d 100%)",
  shimmer:
    "linear-gradient(90deg, #def9ef 0%, #9eead3 32%, #5ebcba 68%, #33c3a5 100%)",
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
