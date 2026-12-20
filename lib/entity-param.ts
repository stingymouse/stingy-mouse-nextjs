const SAFE_ENTITY_PARAM_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Guards dynamic route parameters before forwarding them to backend paths so
 * traversal sequences (`..`), slashes, query/fragment injection, or control
 * characters return 404 immediately.
 */
export function isSafeEntityParam(value: string | null | undefined): value is string {
  return typeof value === "string" && SAFE_ENTITY_PARAM_PATTERN.test(value);
}
