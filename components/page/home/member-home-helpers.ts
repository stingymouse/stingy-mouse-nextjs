import { asRecord } from "@/lib/entity-management";
import {
  type EntityRecord,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

export type ActivityRecord = Record<string, unknown>;

export type PriceAlertRow = {
  pkey: string;
  item_id: string | null;
  enabled: boolean;
  criteria_type: string;
  criteria_value: number | null;
  comparison: string | null;
  frequency: string | null;
  method?: string[];
  Item?: {
    pkey: string;
    name: string;
    image?: string | null;
    logo?: string | null;
    icon?: string | null;
    thumbnail?: string | null;
    media?: unknown;
  } | null;
};

export type SiteAlertRow = {
  pkey: string;
  site_id: string | null;
  enabled: boolean;
  frequency: string | null;
  method?: string[];
  Site?: {
    pkey: string;
    name: string;
    image?: string | null;
    logo?: string | null;
    icon?: string | null;
    thumbnail?: string | null;
    media?: unknown;
  } | null;
};

export type CommentedEntityKind = "news" | "discussion" | "item" | "brand" | "site";

export type CommentedThreadSummary = {
  key: string;
  kind: CommentedEntityKind;
  entityId: string;
  title: string;
  href: string;
  latestComment: string;
  timestamp: string | null;
  commentCount: number;
};

const COMPARISON_SYMBOLS: Record<string, string> = {
  lt: "<",
  lte: "≤",
  eq: "=",
  gt: ">",
  gte: "≥",
};

function readNonEmptyString(record: Record<string, unknown> | null, key: string): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Strips HTML markup linearly (no backtracking regex) so comment snippets
 * render cleanly as single-line previews without exposing raw tags.
 */
export function stripHtmlToPlainPreview(raw: string | null | undefined, maxLength = 140): string {
  if (!raw) {
    return "";
  }

  let output = "";
  let inTag = false;
  for (let index = 0; index < raw.length; index += 1) {
    const ch = raw[index];
    if (ch === "<") {
      inTag = true;
      output += " ";
    } else if (ch === ">") {
      inTag = false;
    } else if (!inTag) {
      output += ch;
    }
  }

  const collapsed = output.replaceAll(/\s+/g, " ").trim();
  if (collapsed.length <= maxLength) {
    return collapsed;
  }
  return `${collapsed.slice(0, maxLength - 1).trimEnd()}…`;
}

function resolveCommentTarget(comment: Record<string, unknown> | null): {
  kind: CommentedEntityKind;
  entityId: string;
  title: string;
  href: string;
} | null {
  const entity = asRecord(comment?.Entity);
  if (!entity) {
    return null;
  }

  const discussion = asRecord(entity.Discussion);
  if (discussion) {
    const entityId = resolveEntityId(discussion, "");
    if (!entityId) return null;
    return {
      kind: "discussion",
      entityId,
      title: resolveEntityTitle(discussion, "Discussion"),
      href: `/news-detail/${encodeURIComponent(entityId)}`,
    };
  }

  const news = asRecord(entity.News);
  if (news) {
    const entityId = resolveEntityId(news, "");
    if (!entityId) return null;
    return {
      kind: "news",
      entityId,
      title: resolveEntityTitle(news, "News"),
      href: `/news-detail/${encodeURIComponent(entityId)}`,
    };
  }

  const item = asRecord(entity.Item);
  if (item) {
    const entityId = resolveEntityId(item, "");
    if (!entityId) return null;
    return {
      kind: "item",
      entityId,
      title: resolveEntityTitle(item, "Item"),
      href: `/item-detail/${encodeURIComponent(entityId)}`,
    };
  }

  const brand = asRecord(entity.Brand);
  if (brand) {
    const entityId = resolveEntityId(brand, "");
    if (!entityId) return null;
    return {
      kind: "brand",
      entityId,
      title: resolveEntityTitle(brand, "Brand"),
      href: `/brand-detail/${encodeURIComponent(entityId)}`,
    };
  }

  const site = asRecord(entity.Site);
  if (site) {
    const entityId = resolveEntityId(site, "");
    if (!entityId) return null;
    return {
      kind: "site",
      entityId,
      title: resolveEntityTitle(site, "Site"),
      href: `/site-detail/${encodeURIComponent(entityId)}`,
    };
  }

  return null;
}

export function extractCommentedThreads(activities: ActivityRecord[]): CommentedThreadSummary[] {
  const map = new Map<string, CommentedThreadSummary>();

  for (const activity of activities) {
    if (readNonEmptyString(activity, "entity_type") !== "c") {
      continue;
    }

    const comment = asRecord(activity.User_comment);
    const target = resolveCommentTarget(comment);
    if (!target) {
      continue;
    }

    const key = `${target.kind}:${target.entityId}`;
    const timestamp =
      readNonEmptyString(comment, "updated_at") ??
      readNonEmptyString(activity, "timestamp");
    const preview = stripHtmlToPlainPreview(readNonEmptyString(comment, "content"));

    const existing = map.get(key);
    if (existing) {
      existing.commentCount += 1;
      const existingMs = existing.timestamp ? Date.parse(existing.timestamp) : 0;
      const nextMs = timestamp ? Date.parse(timestamp) : 0;
      if (nextMs > existingMs) {
        existing.timestamp = timestamp;
        if (preview) {
          existing.latestComment = preview;
        }
      }
      continue;
    }

    map.set(key, {
      key,
      kind: target.kind,
      entityId: target.entityId,
      title: target.title,
      href: target.href,
      latestComment: preview,
      timestamp,
      commentCount: 1,
    });
  }

  return Array.from(map.values()).sort((a, b) => {
    const aMs = a.timestamp ? Date.parse(a.timestamp) : 0;
    const bMs = b.timestamp ? Date.parse(b.timestamp) : 0;
    return (Number.isFinite(bMs) ? bMs : 0) - (Number.isFinite(aMs) ? aMs : 0);
  });
}

export function formatPriceAlertRule(
  row: PriceAlertRow,
  labels: {
    anyPriceChange: string;
    discountLabel: string;
    priceLabel: string;
    vsLowest: string;
    vsLast: string;
  },
): string {
  if (row.criteria_type === "any") {
    return labels.anyPriceChange;
  }

  const isPercentDiscount = row.criteria_type.startsWith("percent_");
  const isDollarDiscount = row.criteria_type.startsWith("dollar_");
  const isDiscount = isPercentDiscount || isDollarDiscount;
  const operator =
    COMPARISON_SYMBOLS[row.comparison ?? ""] ?? (isDiscount ? ">" : "≤");
  const comparisonTag = isDiscount
    ? row.criteria_type.endsWith("lowest")
      ? ` (${labels.vsLowest})`
      : ` (${labels.vsLast})`
    : "";
  const value =
    typeof row.criteria_value === "number"
      ? isPercentDiscount
        ? `${row.criteria_value}%`
        : `$${row.criteria_value}`
      : "";

  return `${isDiscount ? labels.discountLabel : labels.priceLabel} ${operator} ${value}${comparisonTag}`.trim();
}

export function formatAlertFrequency(
  frequency: string | null | undefined,
  labels: {
    frequencyNow: string;
    frequencyDay: string;
    frequencyWeek: string;
  },
): string {
  if (frequency === "day") return labels.frequencyDay;
  if (frequency === "week") return labels.frequencyWeek;
  return labels.frequencyNow;
}

export type WatchlistSubTab = "item" | "brand" | "site";
export type ConversationSubTab = "commented" | "liked";

export function resolveInitialWatchlistTab(
  section?: string | null,
  tab?: string | null,
): WatchlistSubTab {
  if (section === "watchlists" && (tab === "item" || tab === "brand" || tab === "site")) {
    return tab;
  }
  return "item";
}

export function resolveInitialConversationTab(
  section?: string | null,
  tab?: string | null,
): ConversationSubTab {
  if (section === "conversations" && (tab === "commented" || tab === "liked")) {
    return tab;
  }
  return "commented";
}

export type MergedItemAlertEntry = {
  key: string;
  itemId: string;
  itemName: string;
  itemImage: string | null;
  alert: PriceAlertRow | null;
};

export type MergedSiteAlertEntry = {
  key: string;
  siteId: string;
  siteName: string;
  siteImage: string | null;
  alert: SiteAlertRow | null;
};

function alertSortRank(alert: { enabled: boolean } | null): number {
  if (!alert) return 2;
  return alert.enabled ? 0 : 1;
}

function mergeEntitiesWithAlerts<TAlert extends { pkey: string; enabled: boolean }>(
  watched: EntityRecord[],
  alerts: TAlert[],
  readAlertEntity: (row: TAlert) => { id: string; name: string; image?: string | null },
): Array<{
  key: string;
  id: string;
  name: string;
  image: string | null;
  alert: TAlert | null;
}> {
  const byId = new Map<
    string,
    { key: string; id: string; name: string; image: string | null; alert: TAlert | null }
  >();

  for (const row of alerts) {
    const { id, name, image } = readAlertEntity(row);
    byId.set(id || row.pkey, {
      key: row.pkey,
      id,
      name: name || id,
      image: image ?? null,
      alert: row,
    });
  }

  for (const entity of watched) {
    const id = resolveEntityId(entity, "");
    if (!id) continue;
    const entityImage = resolveEntityImage(entity);
    const existing = byId.get(id);
    if (existing) {
      if (!existing.name || existing.name === id) {
        existing.name = resolveEntityTitle(entity, id);
      }
      if (!existing.image && entityImage) {
        existing.image = entityImage;
      }
      continue;
    }
    byId.set(id, {
      key: `watch-${id}`,
      id,
      name: resolveEntityTitle(entity, id),
      image: entityImage,
      alert: null,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => alertSortRank(a.alert) - alertSortRank(b.alert),
  );
}

export function mergeWatchedItemsWithAlerts(
  watchItems: EntityRecord[],
  priceAlerts: PriceAlertRow[],
): MergedItemAlertEntry[] {
  return mergeEntitiesWithAlerts(watchItems, priceAlerts, (row) => ({
    id: row.item_id ?? row.Item?.pkey ?? "",
    name: row.Item?.name ?? row.item_id ?? "",
    image: row.Item ? resolveEntityImage(row.Item) : null,
  })).map(({ key, id, name, image, alert }) => ({
    key,
    itemId: id,
    itemName: name,
    itemImage: image,
    alert,
  }));
}

export function mergeWatchedSitesWithAlerts(
  watchSites: EntityRecord[],
  siteAlerts: SiteAlertRow[],
): MergedSiteAlertEntry[] {
  return mergeEntitiesWithAlerts(watchSites, siteAlerts, (row) => ({
    id: row.site_id ?? row.Site?.pkey ?? "",
    name: row.Site?.name ?? row.site_id ?? "",
    image: row.Site ? resolveEntityImage(row.Site) : null,
  })).map(({ key, id, name, image, alert }) => ({
    key,
    siteId: id,
    siteName: name,
    siteImage: image,
    alert,
  }));
}

export type NewsTopicKind = "brand" | "site" | "item";

export type NewsTopicChip = {
  key: string;
  keyword: string;
  kind: NewsTopicKind;
};

type NewsTopicCandidate = {
  id: string;
  keyword: string | null | undefined;
  kind: NewsTopicKind;
};

function collectNewsTopics(
  candidates: NewsTopicCandidate[],
  maxTopics: number,
): NewsTopicChip[] {
  const seen = new Set<string>();
  const topics: NewsTopicChip[] = [];

  for (const candidate of candidates) {
    if (topics.length >= maxTopics) break;
    const keyword = candidate.keyword?.trim();
    if (!keyword || keyword.length < 2 || keyword === candidate.id) continue;
    const normalized = keyword.toLowerCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    topics.push({
      key: `${candidate.kind}:${candidate.id || normalized}`,
      keyword,
      kind: candidate.kind,
    });
  }

  return topics;
}

function entityToTopicCandidate(
  entity: EntityRecord,
  kind: NewsTopicKind,
): NewsTopicCandidate {
  const id = resolveEntityId(entity, "");
  return {
    id,
    keyword: resolveEntityTitle(entity, ""),
    kind,
  };
}

/**
 * Builds a deduplicated list of external-news search topics from a member's
 * watched brands, stores, and items. Brands and stores come first because
 * concise brand/retailer names match external headlines far better than long
 * product SKUs.
 */
export function extractUserNewsTopics(
  watchBrands: EntityRecord[],
  mergedSites: MergedSiteAlertEntry[],
  mergedItems: MergedItemAlertEntry[],
  maxTopics = 10,
): NewsTopicChip[] {
  return collectNewsTopics(
    [
      ...watchBrands.map((brand) => entityToTopicCandidate(brand, "brand")),
      ...mergedSites.map((site) => ({
        id: site.siteId,
        keyword: site.siteName,
        kind: "site" as const,
      })),
      ...mergedItems.map((item) => ({
        id: item.itemId,
        keyword: item.itemName,
        kind: "item" as const,
      })),
    ],
    maxTopics,
  );
}

/**
 * Builds public external-news search topics from trending catalog brands,
 * stores, and items on the general home overview (no user/auth logic).
 */
export function extractPublicNewsTopics(
  brands: EntityRecord[],
  sites: EntityRecord[],
  items: EntityRecord[],
  maxTopics = 10,
): NewsTopicChip[] {
  return collectNewsTopics(
    [
      ...brands.map((brand) => entityToTopicCandidate(brand, "brand")),
      ...sites.map((site) => entityToTopicCandidate(site, "site")),
      ...items.map((item) => entityToTopicCandidate(item, "item")),
    ],
    maxTopics,
  );
}
