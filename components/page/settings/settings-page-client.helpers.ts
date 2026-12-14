import { getCommonMessages } from "@/i18n/get-common-messages";
import type { EntityKind, EntityRecord } from "@/lib/stingy-mouse-api";

export type RequestRecordLike = {
  title?: string;
  description?: string;
  raw_description?: string;
  type?: string;
  status?: string | null;
  entity_id?: string | null;
  target_id?: string | null;
  display_type?: string;
  display_action?: "create" | "update" | "change" | null;
};

export type RequestEntityReference = {
  kind: EntityKind | "event";
  entityId: string;
};

export type RequestRelatedIds = {
  brandId: string | null;
  familyId: string | null;
};

export type DirectRequestEntityReference = {
  kind: EntityKind;
  entityId: string;
};

export type ParsedRequestSummary = {
  action: "create" | "update" | "change" | null;
  entityType: string | null;
  entityName: string | null;
};

type StateTaxLike = {
  pkey: string;
  name: string | null;
};

type EnrichRequestsDependencies = {
  fetchBackendWithAuth: <T>(path: string, init?: RequestInit) => Promise<T | null>;
  unwrapBackendData: <T>(payload: T | { data?: T } | null) => T | null;
  resolveEntityId: (entity: EntityRecord, fallback?: string) => string;
  resolveEntityTitle: (entity: EntityRecord, fallback: string) => string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function classifyPermissionRecord(record: Record<string, unknown> | null) {
  const label = [
    readString(record, "type"),
    readString(record, "name"),
    readString(record, "pkey"),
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

export function resolvePermissionDisplayName(
  record: Record<string, unknown> | null,
  fallback = "User",
) {
  return readString(record, "name") ?? readString(record, "type") ?? fallback;
}

export function normalizeStateValue(rawState: string | null, states: StateTaxLike[]) {
  if (!rawState) {
    return null;
  }

  const matchedByPkey = states.find((state) => state.pkey === rawState);
  if (matchedByPkey) {
    return matchedByPkey.pkey;
  }

  const matchedByName = states.find((state) => state.name === rawState);
  if (matchedByName) {
    return matchedByName.pkey;
  }

  return rawState;
}

export function buildOptionsKey(items: Array<{ pkey: string; name: string | null }>) {
  return items.map((item) => `${item.pkey}:${item.name ?? ""}`).join("|");
}

export function readBooleanLike(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return value === true || value === 1 || value === "1";
}

export function readTotalCount(payload: { totalCount?: unknown } | null | undefined) {
  const value = payload?.totalCount;
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function formatTabLabel(label: string, count?: number | null) {
  return typeof count === "number" ? `${label} (${count.toLocaleString()})` : label;
}

export function normalizeRequestEntityKind(value: string | undefined | null) {
  const normalized = value?.trim().toLowerCase();

  if (
    normalized === "news" ||
    normalized === "item" ||
    normalized === "site" ||
    normalized === "brand" ||
    normalized === "event"
  ) {
    return normalized;
  }

  return null;
}

function inferRequestAction(request: RequestRecordLike) {
  const title = request.title?.trim().toLowerCase() ?? "";

  if (title.startsWith("request to create:")) {
    return "create" as const;
  }

  if (title.startsWith("request to change:")) {
    return "change" as const;
  }

  return null;
}

function readPrefixedLineValue(
  description: string | undefined,
  prefix: string,
  caseInsensitive = false,
): string | null {
  if (!description) {
    return null;
  }

  const normalizedPrefix = caseInsensitive ? prefix.toLowerCase() : prefix;
  for (const rawLine of description.split(/\r?\n/)) {
    const candidate = caseInsensitive ? rawLine.toLowerCase() : rawLine;
    if (candidate.startsWith(normalizedPrefix)) {
      const value = rawLine.slice(prefix.length).trim();
      if (value) {
        return value;
      }
    }
  }

  return null;
}

function replacePrefixedLine(
  description: string,
  prefix: string,
  replacement: string,
): string {
  const lines = description.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const hasCarriageReturn = rawLine.endsWith("\r");
    const line = hasCarriageReturn ? rawLine.slice(0, -1) : rawLine;
    if (line.startsWith(prefix) && line.slice(prefix.length).trim().length > 0) {
      lines[index] = hasCarriageReturn ? `${replacement}\r` : replacement;
      break;
    }
  }

  return lines.join("\n");
}

function extractEntityDisplayName(description: string | undefined) {
  return readPrefixedLineValue(description, "Entity:");
}

function parseRequestKindLine(description: string | undefined) {
  const rawValue = readPrefixedLineValue(description, "Request kind:", true);
  if (!rawValue) {
    return null;
  }

  const firstSpace = rawValue.search(/\s/);
  if (firstSpace <= 0) {
    return null;
  }

  const action = rawValue.slice(0, firstSpace).toLowerCase();
  const entityType = rawValue.slice(firstSpace).trim().toLowerCase();
  if (
    (action !== "create" && action !== "update") ||
    !/^[a-z_ -]+$/.test(entityType)
  ) {
    return null;
  }

  return {
    action: action as "create" | "update",
    entityType,
  };
}

function readLabeledRequestValue(description: string | undefined, label: string) {
  return readPrefixedLineValue(description, `${label}:`);
}

function isRequestMetadataLine(line: string) {
  return /^(Request kind|Entity(?: type| id)?|Brand(?: id)?|Family(?: id)?|Item(?: id)?|Site(?: id)?|News(?: id)?|Name|Model|Year|Rating|Barcode(?: type)?|Scraping enabled|Images|Resources|URL|Wiki query title|Crunchbase query title|Title|Link|Price|Shipping|Original price|Original shipping|Condition id|YMMV|Start time|End time|Event id|Incentive amount|Incentive details):\s*/i.test(
    line.trim(),
  );
}

function readRequestBody(description: string | undefined) {
  if (!description) {
    return "";
  }

  const separatorIndex = description.indexOf("\n\n");
  if (separatorIndex >= 0) {
    const separatedBody = description.slice(separatorIndex + 2).trim();
    if (separatedBody) {
      return separatedBody;
    }
  }

  const lines = description.split(/\r?\n/);
  let firstBodyLineIndex = -1;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();

    if (!trimmed || isRequestMetadataLine(trimmed)) {
      continue;
    }

    firstBodyLineIndex = index;
    break;
  }

  return firstBodyLineIndex >= 0
    ? lines.slice(firstBodyLineIndex).join("\n").trim()
    : "";
}

function parseRequestImages(value: string | null) {
  if (!value || value === "(none)") {
    return [];
  }

  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseRequestResources(value: string | null) {
  if (!value || value === "(none)") {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is { title?: string; link?: string } =>
            typeof entry === "object" && Boolean(entry),
        )
      : [];
  } catch {
    return [];
  }
}

function parseRequestBoolean(value: string | null, yesValue: string) {
  return value?.trim().toLowerCase() === yesValue.toLowerCase();
}

function parseRequestNumber(value: string | null) {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseRequestTitleFallback(title: string | undefined, expectedPrefix: string) {
  if (!title?.trim()) {
    return "";
  }

  const prefix = `${expectedPrefix}:`;
  return title.startsWith(prefix) ? title.slice(prefix.length).trim() : title.trim();
}

export function parseRequestEntityReference(
  description: string | undefined,
): RequestEntityReference | null {
  if (!description) {
    return null;
  }

  const rawKind = readPrefixedLineValue(description, "Entity type:")?.toLowerCase();
  const entityId = readPrefixedLineValue(description, "Entity id:");

  if (!rawKind || !entityId) {
    return null;
  }

  if (
    rawKind !== "news" &&
    rawKind !== "item" &&
    rawKind !== "brand" &&
    rawKind !== "site" &&
    rawKind !== "event"
  ) {
    return null;
  }

  return {
    kind: rawKind,
    entityId,
  };
}

export function replaceRequestEntityReference(
  description: string | undefined,
  entityTitle: string | null,
) {
  if (!description || !entityTitle) {
    return description;
  }

  const lines = description.split("\n");
  for (let index = 0; index < lines.length - 1; index += 1) {
    const firstLine = lines[index].replace(/\r$/, "");
    const secondLine = lines[index + 1].replace(/\r$/, "");
    if (
      firstLine.startsWith("Entity type:") &&
      firstLine.slice("Entity type:".length).trim().length > 0 &&
      secondLine.startsWith("Entity id:") &&
      secondLine.slice("Entity id:".length).trim().length > 0
    ) {
      const hasCarriageReturn = lines[index + 1].endsWith("\r");
      lines.splice(
        index,
        2,
        hasCarriageReturn ? `Entity: ${entityTitle}\r` : `Entity: ${entityTitle}`,
      );
      return lines.join("\n");
    }
  }

  return description;
}

export function parseRequestRelatedIds(description: string | undefined): RequestRelatedIds {
  if (!description) {
    return { brandId: null, familyId: null };
  }

  return {
    brandId: readPrefixedLineValue(description, "Brand id:"),
    familyId: readPrefixedLineValue(description, "Family id:"),
  };
}

export function replaceRequestRelatedNames(
  description: string | undefined,
  options: {
    brandName?: string | null;
    familyName?: string | null;
  },
) {
  if (!description) {
    return description;
  }

  let nextDescription = description;

  if (options.brandName) {
    nextDescription = replacePrefixedLine(
      nextDescription,
      "Brand id:",
      `Brand: ${options.brandName}`,
    );
  }

  if (options.familyName) {
    nextDescription = replacePrefixedLine(
      nextDescription,
      "Family id:",
      `Family: ${options.familyName}`,
    );
  }

  return nextDescription;
}

export function parseDirectRequestEntityReference(
  description: string | undefined,
): DirectRequestEntityReference | null {
  if (!description) {
    return null;
  }

  const prefixes: Array<{ kind: EntityKind; prefix: string }> = [
    { kind: "brand", prefix: "Brand id:" },
    { kind: "site", prefix: "Site id:" },
    { kind: "item", prefix: "Item id:" },
    { kind: "news", prefix: "News id:" },
  ];

  for (const entry of prefixes) {
    const entityId = readPrefixedLineValue(description, entry.prefix);
    if (entityId) {
      return {
        kind: entry.kind,
        entityId,
      };
    }
  }

  return null;
}

export function replaceDirectRequestEntityReference(
  description: string | undefined,
  reference: DirectRequestEntityReference | null,
  entityTitle: string | null,
) {
  if (!description || !reference || !entityTitle) {
    return description;
  }

  const label =
    reference.kind === "brand"
      ? "Brand"
      : reference.kind === "site"
        ? "Site"
        : reference.kind === "item"
          ? "Item"
          : "News";

  return replacePrefixedLine(
    description,
    `${label} id:`,
    `${label}: ${entityTitle}`,
  );
}

export function summarizeRequestRecord(request: RequestRecordLike): ParsedRequestSummary {
  const requestEntityKind = normalizeRequestEntityKind(request.type);
  const inferredAction = inferRequestAction(request);
  const directEntityId =
    (typeof request.entity_id === "string" && request.entity_id.trim()) ||
    (typeof request.target_id === "string" && request.target_id.trim()) ||
    null;

  if (requestEntityKind && (directEntityId || inferredAction)) {
    return {
      action: directEntityId ? "change" : inferredAction,
      entityType: requestEntityKind,
      entityName: null,
    };
  }

  const kindLine = parseRequestKindLine(request.description);
  if (kindLine) {
    return {
      action: kindLine.action,
      entityType: kindLine.entityType,
      entityName: null,
    };
  }

  const entityReference = parseRequestEntityReference(request.description);
  const entityName = extractEntityDisplayName(request.description);
  if (entityReference) {
    return {
      action: "change",
      entityType: entityReference.kind,
      entityName,
    };
  }

  return {
    action: null,
    entityType: request.type?.trim().toLowerCase() ?? null,
    entityName: null,
  };
}

export function formatRequestDisplayTitle(
  request: RequestRecordLike,
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"],
) {
  const summary = summarizeRequestRecord(request);
  const entityLabel = summary.entityType ?? request.type ?? settingsMessages.requests.unknown;

  if (summary.action === "change") {
    return summary.entityName
      ? `Change ${entityLabel}: ${summary.entityName}`
      : `Change ${entityLabel}`;
  }

  if (summary.action === "create") {
    return request.title?.trim() || `Create ${entityLabel}`;
  }

  if (summary.action === "update") {
    return request.title?.trim() || `Update ${entityLabel}`;
  }

  return request.title?.trim() || settingsMessages.requests.noTitle;
}

export function buildItemRequestDraft(request: RequestRecordLike) {
  const description = request.raw_description ?? request.description;
  const related = parseRequestRelatedIds(description);

  return {
    name:
      readLabeledRequestValue(description, "Name") ??
      parseRequestTitleFallback(request.title, "Create item request"),
    rating: parseRequestNumber(readLabeledRequestValue(description, "Rating")) ?? 3,
    year: parseRequestNumber(readLabeledRequestValue(description, "Year")),
    model: readLabeledRequestValue(description, "Model") ?? "",
    scraping: parseRequestBoolean(
      readLabeledRequestValue(description, "Scraping enabled"),
      "yes",
    ),
    barcode_type: (() => {
      const value = readLabeledRequestValue(description, "Barcode type");
      return value && value !== "(none)" ? value : undefined;
    })(),
    barcode: (() => {
      const value = readLabeledRequestValue(description, "Barcode");
      return value && value !== "(none)" ? value : undefined;
    })(),
    description: readRequestBody(description),
    brand: related.brandId ?? undefined,
    family: related.familyId ?? undefined,
    resources: parseRequestResources(readLabeledRequestValue(description, "Resources")),
    images: parseRequestImages(readLabeledRequestValue(description, "Images")),
  };
}

export function buildSiteRequestDraft(request: RequestRecordLike) {
  const description = request.raw_description ?? request.description;

  return {
    name:
      readLabeledRequestValue(description, "Name") ??
      parseRequestTitleFallback(request.title, "Create site request"),
    url: (() => {
      const value = readLabeledRequestValue(description, "URL");
      return value && value !== "(none)" ? value : "";
    })(),
    wiki_query_title: (() => {
      const value = readLabeledRequestValue(description, "Wiki query title");
      return value && value !== "(none)" ? value : "";
    })(),
    image: (() => {
      const value = readLabeledRequestValue(description, "Image");
      return value && value !== "(none)" ? value : null;
    })(),
  };
}

export function resolveRequestEditorInitialId(
  request: RequestRecordLike,
  expectedKind: "item" | "site" | "news" | "brand",
) {
  const directId =
    (typeof request.entity_id === "string" && request.entity_id.trim()) ||
    (typeof request.target_id === "string" && request.target_id.trim()) ||
    null;
  if (directId) {
    return directId;
  }

  const description = request.raw_description ?? request.description;
  const directReference = parseDirectRequestEntityReference(description);
  if (directReference?.kind === expectedKind) {
    return directReference.entityId;
  }

  const entityReference = parseRequestEntityReference(description);
  if (entityReference?.kind === expectedKind) {
    return entityReference.entityId;
  }

  return null;
}

export function buildNewsRequestDraft(request: RequestRecordLike) {
  const description = request.raw_description ?? request.description;

  return {
    title:
      readLabeledRequestValue(description, "Title") ??
      parseRequestTitleFallback(request.title, "Create news request"),
    link: (() => {
      const link =
        readLabeledRequestValue(description, "Link") ??
        readLabeledRequestValue(description, "URL");
      return link && link !== "(none)" ? link : "";
    })(),
    price: readLabeledRequestValue(description, "Price") ?? "",
    shipping: readLabeledRequestValue(description, "Shipping") ?? "",
    formal_price: readLabeledRequestValue(description, "Original price") ?? undefined,
    formal_shipping: readLabeledRequestValue(description, "Original shipping") ?? undefined,
    rating: parseRequestNumber(readLabeledRequestValue(description, "Rating")) ?? 4,
    condition: readLabeledRequestValue(description, "Condition id") ?? undefined,
    buying_condition: [],
    YMMV: parseRequestBoolean(readLabeledRequestValue(description, "YMMV"), "yes"),
    timed: Boolean(
      readLabeledRequestValue(description, "Start time") ||
        readLabeledRequestValue(description, "End time"),
    ),
    start_time: readLabeledRequestValue(description, "Start time") ?? undefined,
    end_time: readLabeledRequestValue(description, "End time") ?? undefined,
    site: readLabeledRequestValue(description, "Site id") ?? undefined,
    item: readLabeledRequestValue(description, "Item id") ?? undefined,
    event: readLabeledRequestValue(description, "Event id") ?? undefined,
    incentive_amount: readLabeledRequestValue(description, "Incentive amount") ?? "0",
    incentive_info: (() => {
      const value = readLabeledRequestValue(description, "Incentive details");
      return value && value !== "(none)" ? value : "";
    })(),
    description: readRequestBody(description),
    images: parseRequestImages(readLabeledRequestValue(description, "Images")),
  };
}

export function canOpenRequestDraftEditor(request: RequestRecordLike) {
  return (
    (request.display_type === "news" ||
      request.display_type === "item" ||
      request.display_type === "site" ||
      request.display_type === "brand") &&
    (request.display_action === "create" ||
      request.display_action === "update" ||
      request.display_action === "change")
  );
}

export function buildRequestEntityHref(request: RequestRecordLike) {
  const entityId =
    (typeof request.entity_id === "string" && request.entity_id.trim()) ||
    (typeof request.target_id === "string" && request.target_id.trim()) ||
    null;
  const kind = normalizeRequestEntityKind(request.display_type ?? request.type);

  if (!entityId || !kind) {
    return null;
  }

  switch (kind) {
    case "news":
      return `/news-detail/${encodeURIComponent(entityId)}`;
    case "item":
      return `/item-detail/${encodeURIComponent(entityId)}`;
    case "site":
      return `/site-detail/${encodeURIComponent(entityId)}`;
    case "brand":
      return `/brand-detail/${encodeURIComponent(entityId)}`;
    case "event":
      return `/event-list/view/${encodeURIComponent(entityId)}`;
    default:
      return null;
  }
}

export function normalizeRequestStatus(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase();

  if (normalized === "accepted" || normalized === "denied" || normalized === "pending") {
    return normalized;
  }

  return "pending";
}

export function formatRequestStatusLabel(
  record: RequestRecordLike,
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"],
) {
  switch (normalizeRequestStatus(record.status)) {
    case "accepted":
      return settingsMessages.requests.accepted;
    case "denied":
      return settingsMessages.requests.denied;
    default:
      return settingsMessages.requests.pending;
  }
}

export async function enrichRequestsWithEntityNames<T extends RequestRecordLike & { pkey: string }>(
  requests: T[],
  deps: EnrichRequestsDependencies,
) {
  const requestSummaries = new Map(
    requests.map((request) => [request.pkey, summarizeRequestRecord(request)] as const),
  );
  const storedEntityReferences: Array<
    readonly [string, { kind: EntityKind | "event"; entityId: string }]
  > = requests.reduce<Array<readonly [string, { kind: EntityKind | "event"; entityId: string }]>>(
    (result, request) => {
      const summary = requestSummaries.get(request.pkey) ?? summarizeRequestRecord(request);
      const entityId =
        (typeof request.entity_id === "string" && request.entity_id.trim()) ||
        (typeof request.target_id === "string" && request.target_id.trim()) ||
        null;
      const entityType = normalizeRequestEntityKind(summary.entityType);

      if (!entityId || !entityType) {
        return result;
      }

      result.push([`${entityType}:${entityId}`, { kind: entityType, entityId }] as const);
      return result;
    },
    [],
  );
  const storedEntityReferenceEntries = Array.from(new Map(storedEntityReferences).entries());
  const entityReferenceEntries = Array.from(
    new Map(
      requests
        .map((request) => parseRequestEntityReference(request.description))
        .filter((reference): reference is RequestEntityReference => Boolean(reference))
        .map((reference) => [`${reference.kind}:${reference.entityId}`, reference]),
    ).entries(),
  );
  const directEntityReferenceEntries = Array.from(
    new Map(
      requests
        .map((request) => parseDirectRequestEntityReference(request.description))
        .filter((reference): reference is DirectRequestEntityReference => Boolean(reference))
        .map((reference) => [`${reference.kind}:${reference.entityId}`, reference]),
    ).entries(),
  );

  const relatedIds = requests.map((request) => parseRequestRelatedIds(request.description));
  const brandIds = Array.from(
    new Set(relatedIds.map((entry) => entry.brandId).filter((id): id is string => Boolean(id))),
  );
  const familyLookups = Array.from(
    new Map(
      relatedIds
        .filter(
          (entry): entry is { brandId: string; familyId: string } =>
            Boolean(entry.brandId && entry.familyId),
        )
        .map((entry) => [`${entry.brandId}:${entry.familyId}`, entry]),
    ).entries(),
  );
  const entityLookups = Array.from(
    new Map(
      [
        ...storedEntityReferenceEntries.map(([, reference]) => ({
          type: reference.kind,
          pkey: reference.entityId,
        })),
        ...entityReferenceEntries.map(([, reference]) => ({
          type: reference.kind,
          pkey: reference.entityId,
        })),
        ...directEntityReferenceEntries.map(([, reference]) => ({
          type: reference.kind,
          pkey: reference.entityId,
        })),
        ...brandIds.map((brandId) => ({
          type: "brand" as const,
          pkey: brandId,
        })),
      ].map((lookup) => [`${lookup.type}:${lookup.pkey}`, lookup]),
    ).values(),
  );

  const [entityLookupResponse, brandFamilyResponses] = await Promise.all([
    entityLookups.length
      ? deps
          .fetchBackendWithAuth<{
            data?: Array<{ type?: string; pkey?: string; entity?: EntityRecord | null }>;
          }>("/search/type-pkeys", {
            method: "POST",
            body: JSON.stringify({ lookups: entityLookups }),
          })
          .catch(() => ({ data: [] }))
      : Promise.resolve({
          data: [] as Array<{ type?: string; pkey?: string; entity?: EntityRecord | null }>,
        }),
    Promise.all(
      brandIds.map(async (brandId) => {
        try {
          const response = await deps.fetchBackendWithAuth<{ data?: EntityRecord[] }>(
            `/brand/families/${encodeURIComponent(brandId)}`,
          );
          return [brandId, deps.unwrapBackendData(response) ?? []] as const;
        } catch {
          return [brandId, [] as EntityRecord[]] as const;
        }
      }),
    ),
  ]);

  const entityLookupNameByKey = new Map<string, string | null>(
    (deps.unwrapBackendData(entityLookupResponse) ?? []).reduce<Array<[string, string | null]>>(
      (entries, entry) => {
        const type = typeof entry?.type === "string" ? entry.type : null;
        const pkey = typeof entry?.pkey === "string" ? entry.pkey : null;
        const entity = asRecord(entry?.entity ?? null);

        if (!type || !pkey) {
          return entries;
        }

        entries.push([
          `${type}:${pkey}`,
          entity ? deps.resolveEntityTitle(entity, pkey) : null,
        ]);
        return entries;
      },
      [],
    ),
  );

  const storedEntityNameByReference = new Map<string, string | null>(
    storedEntityReferenceEntries.map(([key, reference]) => [
      key,
      entityLookupNameByKey.get(`${reference.kind}:${reference.entityId}`) ?? null,
    ]),
  );
  const entityNameByReference = new Map<string, string | null>(
    entityReferenceEntries.map(([key, reference]) => [
      key,
      entityLookupNameByKey.get(`${reference.kind}:${reference.entityId}`) ?? null,
    ]),
  );
  const directEntityNameByReference = new Map<string, string | null>(
    directEntityReferenceEntries.map(([key, reference]) => [
      key,
      entityLookupNameByKey.get(`${reference.kind}:${reference.entityId}`) ?? null,
    ]),
  );
  const brandNameById = new Map<string, string | null>(
    brandIds.map((brandId) => [brandId, entityLookupNameByKey.get(`brand:${brandId}`) ?? null]),
  );
  const familiesByBrandId = new Map<string, EntityRecord[]>(brandFamilyResponses);
  const familyNameByKey = new Map<string, string | null>(
    familyLookups.map(([key, entry]) => {
      const familyRecord =
        (familiesByBrandId.get(entry.brandId) ?? []).find(
          (family) => deps.resolveEntityId(family, "") === entry.familyId,
        ) ?? null;

      return [key, familyRecord ? deps.resolveEntityTitle(familyRecord, entry.familyId) : null];
    }),
  );

  return requests.map((request) => {
    const summary = requestSummaries.get(request.pkey) ?? summarizeRequestRecord(request);
    const storedEntityId =
      (typeof request.entity_id === "string" && request.entity_id.trim()) ||
      (typeof request.target_id === "string" && request.target_id.trim()) ||
      null;
    const normalizedEntityType = normalizeRequestEntityKind(summary.entityType);
    const storedEntityTitle =
      storedEntityId && normalizedEntityType
        ? storedEntityNameByReference.get(`${normalizedEntityType}:${storedEntityId}`) ?? null
        : null;
    const reference = parseRequestEntityReference(request.description);
    const directReference = parseDirectRequestEntityReference(request.description);
    const related = parseRequestRelatedIds(request.description);
    const entityTitle = reference
      ? entityNameByReference.get(`${reference.kind}:${reference.entityId}`) ?? null
      : null;
    const directEntityTitle = directReference
      ? directEntityNameByReference.get(`${directReference.kind}:${directReference.entityId}`) ??
        null
      : null;
    const brandName = related.brandId ? brandNameById.get(related.brandId) ?? null : null;
    const familyName =
      related.brandId && related.familyId
        ? familyNameByKey.get(`${related.brandId}:${related.familyId}`) ?? null
        : null;

    return {
      ...request,
      raw_description: request.description,
      display_title: (() => {
        const entityLabel = summary.entityType ?? request.type ?? "unknown";
        const preferredEntityName =
          storedEntityTitle ?? entityTitle ?? directEntityTitle ?? summary.entityName;

        if (summary.action === "change") {
          return preferredEntityName
            ? `Change ${entityLabel}: ${preferredEntityName}`
            : `Change ${entityLabel}`;
        }

        if (summary.action === "create") {
          return preferredEntityName ?? (request.title?.trim() || `Create ${entityLabel}`);
        }

        if (summary.action === "update") {
          return preferredEntityName ?? (request.title?.trim() || `Update ${entityLabel}`);
        }

        return preferredEntityName ?? (request.title?.trim() || "Untitled request");
      })(),
      display_type: summary.entityType ?? request.type ?? "unknown",
      display_action: summary.action,
      description: replaceRequestRelatedNames(
        replaceDirectRequestEntityReference(
          replaceRequestEntityReference(request.description, entityTitle),
          directReference,
          directEntityTitle,
        ),
        {
          brandName,
          familyName,
        },
      ),
    };
  });
}
