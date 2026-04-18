const PAGE_SEGMENT = "page";
const SORT_SEGMENT = "sort";
const KEYWORD_SEGMENT = "keyword";
const TAB_SEGMENT = "tab";

function toPositivePage(value: string | undefined) {
  const page = Number.parseInt(value ?? "", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export function parseLegacyKeyValueSegments(segments?: string[]) {
  const values: Record<string, string> = {};

  if (!segments) {
    return values;
  }

  for (let index = 0; index < segments.length; index += 2) {
    const key = segments[index];
    const value = segments[index + 1];

    if (!key || !value) {
      continue;
    }

    values[key] = decodeURIComponent(value);
  }

  return values;
}

export function parseLegacyListSegments(segments?: string[]) {
  const values = parseLegacyKeyValueSegments(segments);

  return {
    page: toPositivePage(values[PAGE_SEGMENT]),
    sort: values[SORT_SEGMENT] ?? "",
  };
}

export function buildLegacyListPath(basePath: string, page = 1, sort = "") {
  const parts = [basePath];

  if (page > 1 || sort) {
    parts.push(PAGE_SEGMENT, String(page));
  }

  if (sort) {
    parts.push(SORT_SEGMENT, sort);
  }

  return parts.join("/");
}

export function buildLegacySearchPath(keyword: string, tab = "") {
  const parts = ["/search", KEYWORD_SEGMENT, encodeURIComponent(keyword)];

  if (tab) {
    parts.push(TAB_SEGMENT, encodeURIComponent(tab));
  }

  return parts.join("/");
}

export function parseLegacySearchSegments(segments?: string[]) {
  const values = parseLegacyKeyValueSegments(segments);

  return {
    keyword: values[KEYWORD_SEGMENT] ?? "",
    tab: values[TAB_SEGMENT] ?? "",
  };
}
