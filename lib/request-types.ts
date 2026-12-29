import { asRecord, readString } from "@/lib/entity-management";

export const CATALOG_REQUEST_TYPES = [
  "program",
  "category",
  "family",
  "brand",
  "site",
  "item",
  "event",
  "others",
] as const;

export type CatalogRequestType = (typeof CATALOG_REQUEST_TYPES)[number];

export type RequestAdminTabKey =
  | "category"
  | "family"
  | "programs"
  | "catalog"
  | "entities"
  | "event"
  | "news"
  | "user";

const TYPE_ALIASES: Record<string, CatalogRequestType> = {
  program: "program",
  programs: "program",
  category: "category",
  categories: "category",
  "item-category": "category",
  family: "family",
  families: "family",
  "item-family": "family",
  brand: "brand",
  brands: "brand",
  site: "site",
  sites: "site",
  item: "item",
  items: "item",
  event: "event",
  events: "event",
  others: "others",
  other: "others",
};

export function normalizeRequestType(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function resolveCatalogRequestType(
  value: string | null | undefined,
  fallback: CatalogRequestType = "others",
): CatalogRequestType {
  const normalized = normalizeRequestType(value);
  return TYPE_ALIASES[normalized] ?? fallback;
}

export function getRequestTypeTagColor(type: string | null | undefined): string {
  switch (normalizeRequestType(type)) {
    case "program":
      return "purple";
    case "category":
      return "cyan";
    case "family":
      return "geekblue";
    case "brand":
      return "blue";
    case "site":
      return "volcano";
    case "item":
      return "green";
    case "event":
      return "gold";
    case "news":
      return "lime";
    case "suggestion":
      return "processing";
    case "bug":
      return "magenta";
    case "enhancement":
      return "orange";
    case "delete-account":
      return "red";
    default:
      return "default";
  }
}

export function getRequestTypeLabel(
  type: string | null | undefined,
  labels: Record<string, string>,
  fallback: string,
): string {
  const normalized = normalizeRequestType(type);
  if (!normalized) {
    return fallback;
  }

  return labels[normalized] ?? type?.trim() ?? fallback;
}

export function resolveRequestStatus(record: {
  status?: string | null;
  completed?: boolean | null;
}): "pending" | "accepted" | "denied" {
  const status = normalizeRequestType(record.status);
  if (status === "denied") {
    return "denied";
  }
  if (status === "accepted" || record.completed) {
    return "accepted";
  }
  return "pending";
}

export function resolveRequestAdminTab(
  type: string | null | undefined,
  isAdmin: boolean,
): RequestAdminTabKey | null {
  switch (normalizeRequestType(type)) {
    case "category":
      return "category";
    case "family":
      return "family";
    case "program":
      return "programs";
    case "brand":
    case "site":
      return isAdmin ? "catalog" : "entities";
    case "item":
      return "entities";
    case "event":
      return "event";
    case "news":
      return "news";
    case "delete-account":
      return isAdmin ? "user" : null;
    default:
      return null;
  }
}

export function resolveRequestEntityLink(record: {
  entity_id?: string | null;
  type?: string | null;
  Entity?: Record<string, unknown> | null;
}): { href: string; label: string | null } | null {
  const entity = asRecord(record.Entity);
  const brand = asRecord(entity?.Brand_Brand_pkeyToEntity);
  const brandId = readString(brand, "pkey");
  if (brandId) {
    return {
      href: `/brand-detail/${encodeURIComponent(brandId)}`,
      label: readString(brand, "name"),
    };
  }

  const site = asRecord(entity?.Site_Site_pkeyToEntity);
  const siteId = readString(site, "pkey");
  if (siteId) {
    return {
      href: `/site-detail/${encodeURIComponent(siteId)}`,
      label: readString(site, "name"),
    };
  }

  const item = asRecord(entity?.Item_Item_pkeyToEntity);
  const itemId = readString(item, "pkey");
  if (itemId) {
    return {
      href: `/item-detail/${encodeURIComponent(itemId)}`,
      label: readString(item, "name"),
    };
  }

  const event = asRecord(entity?.Event_Event_pkeyToEntity);
  const eventId = readString(event, "pkey");
  if (eventId) {
    return {
      href: `/event-list/view/${encodeURIComponent(eventId)}`,
      label: readString(event, "name"),
    };
  }

  const news = asRecord(entity?.News_News_pkeyToEntity);
  const newsId = readString(news, "pkey");
  if (newsId) {
    return {
      href: `/news-detail/${encodeURIComponent(newsId)}`,
      label: readString(news, "title"),
    };
  }

  const entityId = readString(asRecord(record), "entity_id");
  if (!entityId) {
    return null;
  }

  switch (normalizeRequestType(record.type)) {
    case "brand":
      return { href: `/brand-detail/${encodeURIComponent(entityId)}`, label: null };
    case "site":
      return { href: `/site-detail/${encodeURIComponent(entityId)}`, label: null };
    case "item":
      return { href: `/item-detail/${encodeURIComponent(entityId)}`, label: null };
    case "event":
      return { href: `/event-list/view/${encodeURIComponent(entityId)}`, label: null };
    case "news":
      return { href: `/news-detail/${encodeURIComponent(entityId)}`, label: null };
    default:
      return null;
  }
}
