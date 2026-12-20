import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { buildLegacySearchPath } from "@/lib/legacy-route";
import {
  formatDateLabel,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
  type SearchAutocompleteBundle,
  type SearchAutocompleteGroup,
  type SearchCountsBundle,
} from "@/lib/stingy-mouse-api";

export const MIN_SEARCH_LENGTH = 2;
export const LEGACY_MOUSE_UPDATE_KEY = "StingyMouse-Get-Mouse-Update";
export const RECENT_SEARCHES_KEY = "StingyMouse-Recent-Searches";
const MAX_RECENT_SEARCHES = 5;
const MAX_DROPDOWN_ITEMS_PER_GROUP = 5;
const MAX_HIGHLIGHT_TOKENS = 6;

export type SearchEntityKind = "brand" | "item" | "site" | "event" | "news";
export type SearchTab = "all" | "news" | "items" | "sites" | "brands" | "events";

export const SEARCH_ENTITY_ORDER: readonly SearchEntityKind[] = [
  "brand",
  "item",
  "site",
  "event",
  "news",
];

export type SearchSuggestionItem = {
  key: string;
  id: string;
  kind: SearchEntityKind;
  title: string;
  href: string;
  image: string | null;
  subtitle: string | null;
  meta: string | null;
};

export type SearchSuggestionGroup = {
  kind: SearchEntityKind;
  totalCount: number;
  items: SearchSuggestionItem[];
};

export type SearchSuggestionSummary = {
  groups: SearchSuggestionGroup[];
  flatItems: SearchSuggestionItem[];
  totalMatches: number;
  singleMatch: SearchSuggestionItem | null;
};

export type SearchSubmitTarget =
  | {
      kind: "entity";
      href: string;
      label: string;
      entityKind: SearchEntityKind;
    }
  | {
      kind: "results";
      href: string;
    };

export type HighlightSegment = {
  text: string;
  matched: boolean;
};

export function resolveSearchEntityHref(kind: SearchEntityKind, id: string): string {
  const encodedId = encodeURIComponent(id);
  switch (kind) {
    case "brand":
      return `/brand-detail/${encodedId}`;
    case "item":
      return `/item-detail/${encodedId}`;
    case "site":
      return `/site-detail/${encodedId}`;
    case "event":
      return `/event-list/view/${encodedId}`;
    case "news":
      return `/news-detail/${encodedId}`;
  }
}

export function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function formatSearchPrice(value: unknown, locale: SupportedLocale): string | null {
  const numeric = parseNumericValue(value);
  if (numeric === null) {
    return null;
  }

  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
}

export function extractDisplayHost(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const trimmed = value.trim();
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const host = new URL(withProtocol).hostname.replace(/^www\./i, "");
    return host || null;
  } catch {
    return null;
  }
}

function readCleanString(record: EntityRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildSuggestionDetails(
  kind: SearchEntityKind,
  entity: EntityRecord,
  locale: SupportedLocale,
): { subtitle: string | null; meta: string | null } {
  switch (kind) {
    case "news": {
      const site = resolveNestedEntity(entity, "Site");
      const siteName = site ? resolveEntityTitle(site, "") : "";
      const priceLabel = formatSearchPrice(entity.price, locale);
      return {
        subtitle: siteName || null,
        meta: priceLabel,
      };
    }
    case "item": {
      const brand = resolveNestedEntity(entity, "Brand");
      const brandName = brand ? resolveEntityTitle(brand, "") : "";
      const model = readCleanString(entity, "model");
      const year = parseNumericValue(entity.year);
      const parts = [brandName, model, year !== null ? String(year) : null].filter(Boolean);
      return {
        subtitle: parts.length > 0 ? parts.join(" · ") : null,
        meta: null,
      };
    }
    case "brand":
    case "site": {
      return {
        subtitle: extractDisplayHost(entity.url),
        meta: null,
      };
    }
    case "event": {
      const eventType = readCleanString(entity, "event_type");
      const location = readCleanString(entity, "location");
      const startLabel = formatDateLabel(
        readCleanString(entity, "start_time") ?? resolveEntityDate(entity),
      );
      const subtitleParts = [eventType, location].filter(Boolean);
      return {
        subtitle: subtitleParts.length > 0 ? subtitleParts.join(" · ") : null,
        meta: startLabel,
      };
    }
  }
}

function getBundleGroup(
  bundle: SearchAutocompleteBundle,
  kind: SearchEntityKind,
): SearchAutocompleteGroup {
  switch (kind) {
    case "brand":
      return bundle.brands;
    case "item":
      return bundle.items;
    case "site":
      return bundle.sites;
    case "event":
      return bundle.events;
    case "news":
      return bundle.news;
  }
}

export function buildSuggestionSummary(
  bundle: SearchAutocompleteBundle | null,
  locale: SupportedLocale,
  maxItemsPerGroup = MAX_DROPDOWN_ITEMS_PER_GROUP,
): SearchSuggestionSummary {
  if (!bundle) {
    return {
      groups: [],
      flatItems: [],
      totalMatches: 0,
      singleMatch: null,
    };
  }

  const groups: SearchSuggestionGroup[] = [];
  const flatItems: SearchSuggestionItem[] = [];
  let totalMatches = 0;

  for (const kind of SEARCH_ENTITY_ORDER) {
    const rawGroup = getBundleGroup(bundle, kind);
    const seenHrefs = new Set<string>();
    const items: SearchSuggestionItem[] = [];

    rawGroup.items.forEach((entity, index) => {
      const id = resolveEntityId(entity, `${kind}-${index + 1}`);
      const href = resolveSearchEntityHref(kind, id);
      if (seenHrefs.has(href)) {
        return;
      }
      seenHrefs.add(href);

      if (items.length >= maxItemsPerGroup) {
        return;
      }

      const title = resolveEntityTitle(entity, `${kind} ${index + 1}`);
      const { subtitle, meta } = buildSuggestionDetails(kind, entity, locale);
      const item: SearchSuggestionItem = {
        key: `${kind}:${id}`,
        id,
        kind,
        title,
        href,
        image: resolveEntityImage(entity),
        subtitle,
        meta,
      };
      items.push(item);
      flatItems.push(item);
    });

    const effectiveCount = Math.max(rawGroup.totalCount, items.length);
    totalMatches += effectiveCount;

    if (effectiveCount > 0 && items.length > 0) {
      groups.push({
        kind,
        totalCount: effectiveCount,
        items,
      });
    }
  }

  const singleMatch =
    totalMatches === 1 && flatItems.length === 1 ? flatItems[0] : null;

  return {
    groups,
    flatItems,
    totalMatches,
    singleMatch,
  };
}

export function resolveSearchSubmitTarget(
  bundle: SearchAutocompleteBundle | null,
  keyword: string,
  locale: SupportedLocale = "en",
  tab = "",
): SearchSubmitTarget {
  const summary = buildSuggestionSummary(bundle, locale, 2);

  if (summary.singleMatch) {
    return {
      kind: "entity",
      href: summary.singleMatch.href,
      label: summary.singleMatch.title,
      entityKind: summary.singleMatch.kind,
    };
  }

  return {
    kind: "results",
    href: buildLegacySearchPath(keyword, tab === "all" ? "" : tab),
  };
}

export function sumSearchCounts(counts: SearchCountsBundle): number {
  return counts.news + counts.items + counts.sites + counts.brands + counts.events;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitHighlightSegments(text: string, keyword: string): HighlightSegment[] {
  const tokens = Array.from(
    new Set(
      keyword
        .trim()
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 2)
        .slice(0, MAX_HIGHLIGHT_TOKENS),
    ),
  ).sort((left, right) => right.length - left.length);

  if (!text || tokens.length === 0) {
    return [{ text, matched: false }];
  }

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
  const lowerTokens = new Set(tokens.map((token) => token.toLowerCase()));
  const parts = text.split(pattern).filter((segment) => segment.length > 0);

  return parts.map((segment) => ({
    text: segment,
    matched: lowerTokens.has(segment.toLowerCase()),
  }));
}

export function readLegacyMouseUpdatePreference(): boolean {
  try {
    const storedValue = window.localStorage.getItem(LEGACY_MOUSE_UPDATE_KEY);
    if (!storedValue) {
      return false;
    }
    return JSON.parse(storedValue) === true;
  } catch {
    return false;
  }
}

export function writeLegacyMouseUpdatePreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(LEGACY_MOUSE_UPDATE_KEY, enabled ? "true" : "false");
  } catch {
    // Storage unavailable in restricted/private contexts.
  }
}

export function readRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length >= MIN_SEARCH_LENGTH)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function recordRecentSearch(keyword: string): string[] {
  const cleaned = keyword.trim();
  if (cleaned.length < MIN_SEARCH_LENGTH) {
    return readRecentSearches();
  }

  const existing = readRecentSearches().filter(
    (entry) => entry.toLowerCase() !== cleaned.toLowerCase(),
  );
  const next = [cleaned, ...existing].slice(0, MAX_RECENT_SEARCHES);

  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable in restricted/private contexts.
  }

  return next;
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Storage unavailable in restricted/private contexts.
  }
}
