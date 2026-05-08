import { EntityRecord } from "@/lib/stingy-mouse-api";

export type ManagedEntityKind = "news" | "item" | "site" | "brand" | "event";

type RecordLike = Record<string, unknown> | null | undefined;

export function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

export function readString(record: RecordLike, keys: string | string[]) {
  const keyList = Array.isArray(keys) ? keys : [keys];

  for (const key of keyList) {
    const value = record?.[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

export function getPermissionType(profile: RecordLike) {
  const permission = asRecord(asRecord(profile)?.Permission);
  const label = [
    readString(permission, "type"),
    readString(permission, "name"),
    readString(permission, "pkey"),
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLowerCase();

  if (label.includes("admin")) {
    return "admin" as const;
  }

  if (label.includes("moderator")) {
    return "moderator" as const;
  }

  if (label.includes("prime") && label.includes("user")) {
    return "prime_user" as const;
  }

  return "user" as const;
}

export function canModerateEntities(profile: RecordLike) {
  const permissionType = getPermissionType(profile);
  return permissionType === "admin" || permissionType === "moderator";
}

export function getProfileEntityId(profile: RecordLike) {
  return readString(profile, ["pkey", "id", "uuid"]);
}

export function resolveEntityOwnerId(entity: EntityRecord | null) {
  const record = asRecord(entity);
  const directOwnerId = readString(record, ["user_id", "userId", "author_id", "authorId"]);

  if (directOwnerId) {
    return directOwnerId;
  }

  return readString(asRecord(record?.User), ["pkey", "id", "uuid"]);
}

export function isEntityOwner(entity: EntityRecord | null, profile: RecordLike) {
  const ownerId = resolveEntityOwnerId(entity);
  const profileId = getProfileEntityId(profile);
  return Boolean(ownerId && profileId && ownerId === profileId);
}

export function canCreateEntity(kind: ManagedEntityKind, profile: RecordLike) {
  if (!profile) {
    return false;
  }

  if (kind === "news") {
    return true;
  }

  return canModerateEntities(profile);
}

export function canEditEntity(
  kind: ManagedEntityKind,
  profile: RecordLike,
  entity: EntityRecord | null,
) {
  if (!profile) {
    return false;
  }

  if (canModerateEntities(profile)) {
    return true;
  }

  return kind === "news" && isEntityOwner(entity, profile);
}

export function canDeleteEntity(
  kind: ManagedEntityKind,
  profile: RecordLike,
  entity: EntityRecord | null,
) {
  return canEditEntity(kind, profile, entity);
}

export function getCreateEntityLabel(kind: ManagedEntityKind) {
  switch (kind) {
    case "news":
      return "news post";
    case "item":
      return "item";
    case "site":
      return "site";
    case "brand":
      return "brand";
    case "event":
      return "event";
    default:
      return "record";
  }
}

export function getRequestTypeForEntityChange(kind: ManagedEntityKind) {
  if (kind === "brand" || kind === "site") {
    return kind;
  }

  return "others";
}

export const entityManagementListPath: Record<ManagedEntityKind, string> = {
  news: "/news-list",
  item: "/item-list",
  site: "/site-list",
  brand: "/brand-list",
  event: "/event-list",
};
