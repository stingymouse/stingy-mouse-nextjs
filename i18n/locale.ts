export const LOCALE_STORAGE_KEY = "stingymouse.locale";
export const LOCALE_COOKIE_KEY = "stingymouse.locale";
export const DEFAULT_LOCALE = "en";

export const SUPPORTED_LOCALES = [
  { value: "en", label: "English" },
  { value: "zh-Hant", label: "繁體中文" },
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]["value"];

function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return SUPPORTED_LOCALES.some((entry) => entry.value === value);
}

export function normalizeLocale(value: string | null | undefined): SupportedLocale | null {
  if (!value) {
    return null;
  }

  if (isSupportedLocale(value)) {
    return value;
  }

  const normalized = value.toLowerCase();

  if (
    normalized.startsWith("zh-hant") ||
    normalized.startsWith("zh-tw") ||
    normalized.startsWith("zh-hk") ||
    normalized.startsWith("zh-mo")
  ) {
    return "zh-Hant";
  }

  if (normalized.startsWith("en")) {
    return "en";
  }

  return null;
}

export function detectBrowserLocale(): SupportedLocale {
  if (typeof navigator === "undefined") {
    return DEFAULT_LOCALE;
  }

  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ];

  for (const candidate of candidates) {
    const locale = normalizeLocale(candidate);
    if (locale) {
      return locale;
    }
  }

  return DEFAULT_LOCALE;
}

export function readStoredLocale(): SupportedLocale | null {
  if (typeof window === "undefined") {
    return null;
  }

  return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
}

export function readDocumentLocale(): SupportedLocale | null {
  if (typeof document === "undefined") {
    return null;
  }

  return normalizeLocale(document.documentElement.lang);
}

export function readCookieLocale(cookieValue: string | null | undefined): SupportedLocale | null {
  return normalizeLocale(cookieValue);
}

export function persistLocale(locale: SupportedLocale) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  document.documentElement.lang = locale;
  document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(locale)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  window.dispatchEvent(
    new CustomEvent("stingymouse:locale-change", {
      detail: { locale },
    }),
  );
}
