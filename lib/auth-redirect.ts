const AUTH_EXCLUDED_PREFIXES = ["/login", "/logout", "/verify", "/verify-email-notice"];

export function sanitizeRedirectPath(raw: string | null | undefined, fallback = "/home") {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  if (AUTH_EXCLUDED_PREFIXES.some((prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`) || trimmed.startsWith(`${prefix}?`))) {
    return fallback;
  }

  return trimmed;
}

export function buildLoginHref(currentPath?: string | null) {
  const safePath = sanitizeRedirectPath(currentPath, "");
  if (!safePath || safePath === "/home" || safePath === "/") {
    return "/login";
  }

  return `/login?redirect=${encodeURIComponent(safePath)}`;
}
