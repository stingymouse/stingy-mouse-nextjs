const AUTH_EXCLUDED_PREFIXES = ["/login", "/logout", "/verify", "/verify-email-notice"];
const CONTROL_OR_BACKSLASH_PATTERN = /[\u0000-\u001F\u007F\\]/;
const SENTINEL_ORIGIN = "https://stingymouse.invalid";

export function sanitizeRedirectPath(raw: string | null | undefined, fallback = "/home") {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    CONTROL_OR_BACKSLASH_PATTERN.test(trimmed)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, SENTINEL_ORIGIN);
  } catch {
    return fallback;
  }

  if (parsed.origin !== SENTINEL_ORIGIN || !parsed.pathname.startsWith("/")) {
    return fallback;
  }

  if (
    AUTH_EXCLUDED_PREFIXES.some(
      (prefix) =>
        parsed.pathname === prefix ||
        parsed.pathname.startsWith(`${prefix}/`),
    )
  ) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

export function buildLoginHref(currentPath?: string | null) {
  const safePath = sanitizeRedirectPath(currentPath, "");
  if (!safePath || safePath === "/home" || safePath === "/") {
    return "/login";
  }

  return `/login?redirect=${encodeURIComponent(safePath)}`;
}
