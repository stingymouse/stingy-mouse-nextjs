"use client";

import Link from "next/link";
import {
  App as AntdApp,
  Avatar,
  Button,
  Input,
  Select,
  Switch,
  Modal,
  Checkbox,
  Tag,
  type CheckboxChangeEvent,
} from "antd";
import React from "react";
import { Tooltip } from "antd";
import { PlusOutlined, InfoCircleOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { BrandSavePageClient } from "@/components/page/brand/brand-save-page-client";
import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { SiteSavePageClient } from "@/components/page/site/site-save-page-client";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SettingsEntityListPanel,
  SettingsMessagesPanel,
  SettingsPostedNewsTable,
  SettingsRequestsPanel,
  SettingsSignInPrompt,
  SettingsStatsPanel,
  SettingsUnpublishedEntitiesPanel,
  SettingsUsersPanel,
} from "@/components/page/settings/settings-panels";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "@/i18n/locale";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { canModerateEntities } from "@/lib/entity-management";
import {
  EntityKind,
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SettingsPageClientProps = {
  initialTab: string;
  initialSelectedWatchItemId?: string | null;
  initialSelectedWatchItemSubTab?: string | null;
  watchOnly?: boolean;
};

type MessageThread = {
  pkey: string;
  name?: string;
  icon?: string;
  email?: string;
};

type MessageRecord = {
  pkey: string;
  content?: string;
  timestamp?: string;
  sender_id?: string;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  raw_description?: string;
  type?: string;
  status?: string | null;
  completed?: boolean;
  reviewer_comment?: string | null;
  User?: Record<string, unknown> | null;
  entity_id?: string | null;
  target_id?: string | null;
  display_title?: string;
  display_type?: string;
  display_action?: "create" | "update" | "change" | null;
};

type RequestEntityReference = {
  kind: EntityKind | "event";
  entityId: string;
};

type ParsedRequestSummary = {
  action: "create" | "update" | "change" | null;
  entityType: string | null;
  entityName: string | null;
};

type RequestRelatedIds = {
  brandId: string | null;
  familyId: string | null;
};

type DirectRequestEntityReference = {
  kind: EntityKind;
  entityId: string;
};

type ActivityRecord = Record<string, unknown>;
type ProfileRecord = Record<string, unknown> | null;
type LoadingSetter = (key: string, next: boolean) => void;

type UserType = {
  pkey: string;
  name: string | null;
};

type PermissionOption = {
  pkey: string;
  name: string | null;
  type: string | null;
};

type AdminUserRecord = {
  pkey: string;
  email?: string | null;
  name?: string | null;
  icon?: string | null;
  provider?: string | null;
  uid?: string | null;
  last_signed_in_time?: string | null;
  type?: string | null;
  active?: boolean | number | string | null;
  Permission?: Record<string, unknown> | null;
};

type AdminUsersPaginationState = {
  current: number;
};

type StateTax = {
  pkey: string;
  name: string | null;
  state_rate: number;
  average_local_rate: number;
};

type CountResponse<T> = {
  data?: T;
  totalCount?: number | null;
};

type TabCountKey =
  | "news"
  | "item"
  | "brand"
  | "site"
  | "message"
  | "posted"
  | "request"
  | "unpublished"
  | "users";

type ProfileFormState = {
  sourceKey: string;
  name: string;
  email: string;
  specialOccupation: string | null;
  selectedState: string | null;
  dirty: boolean;
};

type UploadUrlResponse = {
  data?: string;
};

type ModeratedEntityKind = "news" | "item" | "brand" | "site" | "event";

type UnpublishedEntityRow = {
  key: string;
  kind: ModeratedEntityKind;
  entity: EntityRecord;
};

type AdminEntityEditorState = {
  kind: ModeratedEntityKind;
  entityId: string;
  entityTitle: string;
};

type RequestEditorState =
  | {
      kind: "brand";
      request: RequestRecord;
      initialId: string | null;
    }
  | {
      kind: "item";
      request: RequestRecord;
      draft: ReturnType<typeof buildItemRequestDraft>;
      initialId: string | null;
    }
  | {
      kind: "site";
      request: RequestRecord;
      draft: ReturnType<typeof buildSiteRequestDraft>;
      initialId: string | null;
    }
  | {
      kind: "news";
      request: RequestRecord;
      draft: ReturnType<typeof buildNewsRequestDraft>;
      initialId?: string | null;
    };

const FALLBACK_USER_TYPES: UserType[] = [
  { pkey: "student", name: "Student" },
  { pkey: "teacher", name: "Teacher" },
  { pkey: "senior", name: "Senior Citizen" },
  { pkey: "veteran", name: "Veteran" },
  { pkey: "military", name: "Military Personnel" },
];

const FALLBACK_STATE_TAXES: StateTax[] = [
  { pkey: "ca", name: "California", state_rate: 7.25, average_local_rate: 1.5 },
  { pkey: "ny", name: "New York", state_rate: 4, average_local_rate: 4 },
  { pkey: "tx", name: "Texas", state_rate: 6.25, average_local_rate: 2 },
  { pkey: "fl", name: "Florida", state_rate: 6, average_local_rate: 1.5 },
];

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function classifyPermissionRecord(record: Record<string, unknown> | null) {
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

function resolvePermissionDisplayName(record: Record<string, unknown> | null, fallback = "User") {
  return readString(record, "name") ?? readString(record, "type") ?? fallback;
}

function normalizeStateValue(rawState: string | null, states: StateTax[]) {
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

function buildOptionsKey(items: Array<{ pkey: string; name: string | null }>) {
  return items.map((item) => `${item.pkey}:${item.name ?? ""}`).join("|");
}

function readBooleanLike(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return value === true || value === 1 || value === "1";
}


function readTotalCount(payload: { totalCount?: unknown } | null | undefined) {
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

function formatTabLabel(label: string, count?: number | null) {
  return typeof count === "number" ? `${label} (${count.toLocaleString()})` : label;
}

function getProfileId(profile: ProfileRecord) {
  return readString(profile, "pkey");
}

function formatDate(
  value: unknown,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(locale === "zh-Hant" ? "zh-TW" : "en-US", options ?? {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}


function parseRequestEntityReference(description: string | undefined): RequestEntityReference | null {
  if (!description) {
    return null;
  }

  const typeMatch = description.match(/^Entity type:\s*(.+)$/m);
  const idMatch = description.match(/^Entity id:\s*(.+)$/m);
  const rawKind = typeMatch?.[1]?.trim().toLowerCase();
  const entityId = idMatch?.[1]?.trim();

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

function replaceRequestEntityReference(
  description: string | undefined,
  entityTitle: string | null,
) {
  if (!description || !entityTitle) {
    return description;
  }

  return description.replace(
    /^Entity type:\s*.+$\nEntity id:\s*.+$/m,
    `Entity: ${entityTitle}`,
  );
}

function parseRequestRelatedIds(description: string | undefined): RequestRelatedIds {
  if (!description) {
    return { brandId: null, familyId: null };
  }

  const brandMatch = description.match(/^Brand id:\s*(.+)$/m);
  const familyMatch = description.match(/^Family id:\s*(.+)$/m);

  return {
    brandId: brandMatch?.[1]?.trim() || null,
    familyId: familyMatch?.[1]?.trim() || null,
  };
}

function replaceRequestRelatedNames(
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
    nextDescription = nextDescription.replace(
      /^Brand id:\s*.+$/m,
      `Brand: ${options.brandName}`,
    );
  }

  if (options.familyName) {
    nextDescription = nextDescription.replace(
      /^Family id:\s*.+$/m,
      `Family: ${options.familyName}`,
    );
  }

  return nextDescription;
}

function parseDirectRequestEntityReference(
  description: string | undefined,
): DirectRequestEntityReference | null {
  if (!description) {
    return null;
  }

  const patterns: Array<{ kind: EntityKind; pattern: RegExp }> = [
    { kind: "brand", pattern: /^Brand id:\s*(.+)$/m },
    { kind: "site", pattern: /^Site id:\s*(.+)$/m },
    { kind: "item", pattern: /^Item id:\s*(.+)$/m },
    { kind: "news", pattern: /^News id:\s*(.+)$/m },
  ];

  for (const entry of patterns) {
    const match = description.match(entry.pattern);
    const entityId = match?.[1]?.trim();
    if (entityId) {
      return {
        kind: entry.kind,
        entityId,
      };
    }
  }

  return null;
}

function replaceDirectRequestEntityReference(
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

  return description.replace(
    new RegExp(`^${label} id:\\s*.+$`, "m"),
    `${label}: ${entityTitle}`,
  );
}

function parseRequestKindLine(description: string | undefined) {
  if (!description) {
    return null;
  }

  const match = description.match(/^Request kind:\s*(create|update)\s+([a-z_ -]+)$/im);
  if (!match) {
    return null;
  }

  return {
    action: match[1].toLowerCase() as "create" | "update",
    entityType: match[2].trim().toLowerCase(),
  };
}

function normalizeRequestEntityKind(value: string | undefined | null) {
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

function inferRequestEntityKindFromEntity(record: RequestRecord) {
  const entity = asRecord((record as Record<string, unknown>).Entity);
  if (!entity) {
    return null;
  }

  if (asRecord(entity.News_News_pkeyToEntity)) {
    return "news" as const;
  }
  if (asRecord(entity.Item_Item_pkeyToEntity)) {
    return "item" as const;
  }
  if (asRecord(entity.Site_Site_pkeyToEntity)) {
    return "site" as const;
  }
  if (asRecord(entity.Brand_Brand_pkeyToEntity)) {
    return "brand" as const;
  }
  if (asRecord(entity.Event_Event_pkeyToEntity)) {
    return "event" as const;
  }

  return null;
}

function inferRequestAction(request: RequestRecord) {
  const title = request.title?.trim().toLowerCase() ?? "";

  if (title.startsWith("request to create:")) {
    return "create" as const;
  }

  if (title.startsWith("request to change:")) {
    return "change" as const;
  }

  return null;
}

function extractEntityDisplayName(description: string | undefined) {
  if (!description) {
    return null;
  }

  const entityMatch = description.match(/^Entity:\s*(.+)$/m);
  if (!entityMatch?.[1]?.trim()) {
    return null;
  }

  return entityMatch[1].trim();
}

function summarizeRequestRecord(request: RequestRecord): ParsedRequestSummary {
  const requestEntityKind =
    normalizeRequestEntityKind(request.type) ?? inferRequestEntityKindFromEntity(request);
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

function formatRequestDisplayTitle(
  request: RequestRecord,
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

function readLabeledRequestValue(description: string | undefined, label: string) {
  if (!description) {
    return null;
  }

  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = description.match(new RegExp(`^${escapedLabel}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() || null;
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
      ? parsed.filter((entry): entry is { title?: string; link?: string } => typeof entry === "object" && Boolean(entry))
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

function buildItemRequestDraft(request: RequestRecord) {
  const description = request.raw_description ?? request.description;
  const related = parseRequestRelatedIds(description);

  return {
    name: readLabeledRequestValue(description, "Name") ?? parseRequestTitleFallback(request.title, "Create item request"),
    rating: parseRequestNumber(readLabeledRequestValue(description, "Rating")) ?? 3,
    year: parseRequestNumber(readLabeledRequestValue(description, "Year")),
    model: readLabeledRequestValue(description, "Model") ?? "",
    scraping: parseRequestBoolean(readLabeledRequestValue(description, "Scraping enabled"), "yes"),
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

function buildSiteRequestDraft(request: RequestRecord) {
  const description = request.raw_description ?? request.description;

  return {
    name: readLabeledRequestValue(description, "Name") ?? parseRequestTitleFallback(request.title, "Create site request"),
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

function resolveRequestEditorInitialId(
  request: RequestRecord,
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

function buildNewsRequestDraft(request: RequestRecord) {
  const description = request.raw_description ?? request.description;

  return {
    title: readLabeledRequestValue(description, "Title") ?? parseRequestTitleFallback(request.title, "Create news request"),
    link: (() => {
      const link = readLabeledRequestValue(description, "Link") ?? readLabeledRequestValue(description, "URL");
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
    timed: Boolean(readLabeledRequestValue(description, "Start time") || readLabeledRequestValue(description, "End time")),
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

function canOpenRequestDraftEditor(request: RequestRecord) {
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

function buildRequestEntityHref(record: RequestRecord) {
  const entityId =
    (typeof record.entity_id === "string" && record.entity_id.trim()) ||
    (typeof record.target_id === "string" && record.target_id.trim()) ||
    null;
  const kind = normalizeRequestEntityKind(record.display_type ?? record.type);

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

function resolveRequestSubmitterRecord(request: RequestRecord) {
  const directUser = asRecord(request.User);
  if (directUser) {
    return directUser;
  }

  const entries = Object.entries(request as Record<string, unknown>);
  for (const [key, value] of entries) {
    if (!key.toLowerCase().includes("user")) {
      continue;
    }

    const record = asRecord(value);
    if (!record) {
      continue;
    }

    if (readString(record, "name") || readString(record, "email") || readString(record, "pkey")) {
      return record;
    }
  }

  return null;
}

function resolveRequestReviewerRecord(request: RequestRecord) {
  const directReviewer = asRecord(
    (request as Record<string, unknown>).User_User_request_reviewerToUser,
  );
  if (directReviewer) {
    return directReviewer;
  }

  const entries = Object.entries(request as Record<string, unknown>);
  for (const [key, value] of entries) {
    if (!key.toLowerCase().includes("reviewer")) {
      continue;
    }

    const record = asRecord(value);
    if (!record) {
      continue;
    }

    if (readString(record, "name") || readString(record, "email") || readString(record, "pkey")) {
      return record;
    }
  }

  return null;
}

function renderRequestSubmitter(request: RequestRecord, fallbackLabel: string) {
  const user = resolveRequestSubmitterRecord(request);
  const userId = readString(user, "pkey");
  const userName = readString(user, "name") ?? readString(user, "email");

  if (!userName) {
    return fallbackLabel;
  }

  if (!userId) {
    return userName;
  }

  return (
    <Link href={`/user/${encodeURIComponent(userId)}`} className="text-[#007c83] underline">
      {userName}
    </Link>
  );
}

function renderRequestReviewer(request: RequestRecord, fallbackLabel: string) {
  const user = resolveRequestReviewerRecord(request);
  const userId = readString(user, "pkey");
  const userName = readString(user, "name") ?? readString(user, "email");

  if (!userName) {
    return fallbackLabel;
  }

  if (!userId) {
    return userName;
  }

  return (
    <Link href={`/user/${encodeURIComponent(userId)}`} className="text-[#007c83] underline">
      {userName}
    </Link>
  );
}

const NO_REVIEWER_LABEL = "No reviewer assigned yet.";

function normalizeRequestStatus(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase();

  if (normalized === "accepted" || normalized === "denied" || normalized === "pending") {
    return normalized;
  }

  return "pending";
}

function formatRequestStatusLabel(
  record: RequestRecord,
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

function renderEntityCreator(entity: EntityRecord, fallbackLabel: string) {
  const user = asRecord(asRecord(entity)?.User);
  const userId = readString(user, "pkey");
  const userName = readString(user, "name") ?? readString(user, "email");

  if (!userName) {
    return fallbackLabel;
  }

  if (!userId) {
    return userName;
  }

  return (
    <Link href={`/user/${encodeURIComponent(userId)}`} className="text-[#007c83] underline">
      {userName}
    </Link>
  );
}

async function enrichRequestsWithEntityNames(requests: RequestRecord[]) {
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
  const storedEntityReferenceEntries = Array.from(
    new Map(storedEntityReferences).entries(),
  );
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
        .filter((entry): entry is { brandId: string; familyId: string } => Boolean(entry.brandId && entry.familyId))
        .map((entry) => [`${entry.brandId}:${entry.familyId}`, entry]),
    ).entries(),
  );

  const [resolvedStoredEntityEntries, resolvedEntityEntries, resolvedDirectEntityEntries, resolvedBrandEntries, resolvedFamilyEntries] = await Promise.all([
    Promise.all(
      storedEntityReferenceEntries.map(async ([key, reference]) => {
        try {
          const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
            "/search/type-pkey",
            {
              method: "POST",
              body: JSON.stringify({
                type: reference.kind,
                pkey: reference.entityId,
              }),
            },
          );
          const entity = asRecord(unwrapBackendData(response));
          return [key, entity ? resolveEntityTitle(entity, reference.entityId) : null] as const;
        } catch {
          return [key, null] as const;
        }
      }),
    ),
    Promise.all(
      entityReferenceEntries.map(async ([key, reference]) => {
        try {
          const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
            "/search/type-pkey",
            {
              method: "POST",
              body: JSON.stringify({
                type: reference.kind,
                pkey: reference.entityId,
              }),
            },
          );
          const entity = asRecord(unwrapBackendData(response));
          return [key, entity ? resolveEntityTitle(entity, reference.entityId) : null] as const;
        } catch {
          return [key, null] as const;
        }
      }),
    ),
    Promise.all(
      directEntityReferenceEntries.map(async ([key, reference]) => {
        try {
          const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
            "/search/type-pkey",
            {
              method: "POST",
              body: JSON.stringify({
                type: reference.kind,
                pkey: reference.entityId,
              }),
            },
          );
          const entity = asRecord(unwrapBackendData(response));
          return [key, entity ? resolveEntityTitle(entity, reference.entityId) : null] as const;
        } catch {
          return [key, null] as const;
        }
      }),
    ),
    Promise.all(
      brandIds.map(async (brandId) => {
        try {
          const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
            "/search/type-pkey",
            {
              method: "POST",
              body: JSON.stringify({
                type: "brand",
                pkey: brandId,
              }),
            },
          );
          const entity = asRecord(unwrapBackendData(response));
          return [brandId, entity ? resolveEntityTitle(entity, brandId) : null] as const;
        } catch {
          return [brandId, null] as const;
        }
      }),
    ),
    Promise.all(
      familyLookups.map(async ([key, entry]) => {
        try {
          const response = await fetchBackendWithAuth<{ data?: EntityRecord[] }>(
            `/brand/families/${encodeURIComponent(entry.brandId)}`,
          );
          const families = unwrapBackendData(response) ?? [];
          const familyRecord =
            families.find((family) => resolveEntityId(family, "") === entry.familyId) ?? null;
          return [key, familyRecord ? resolveEntityTitle(familyRecord, entry.familyId) : null] as const;
        } catch {
          return [key, null] as const;
        }
      }),
    ),
  ]);

  const storedEntityNameByReference = new Map<string, string | null>(resolvedStoredEntityEntries);
  const entityNameByReference = new Map<string, string | null>(resolvedEntityEntries);
  const directEntityNameByReference = new Map<string, string | null>(resolvedDirectEntityEntries);
  const brandNameById = new Map<string, string | null>(resolvedBrandEntries);
  const familyNameByKey = new Map<string, string | null>(resolvedFamilyEntries);

  return requests.map((request) => {
    const summary = requestSummaries.get(request.pkey) ?? summarizeRequestRecord(request);
    const storedEntityId =
      (typeof request.entity_id === "string" && request.entity_id.trim()) ||
      (typeof request.target_id === "string" && request.target_id.trim()) ||
      null;
    const storedEntityTitle =
      storedEntityId && normalizeRequestEntityKind(summary.entityType)
        ? storedEntityNameByReference.get(
            `${normalizeRequestEntityKind(summary.entityType)}:${storedEntityId}`,
          ) ?? null
        : null;
    const reference = parseRequestEntityReference(request.description);
    const directReference = parseDirectRequestEntityReference(request.description);
    const related = parseRequestRelatedIds(request.description);
    const entityTitle = reference
      ? entityNameByReference.get(`${reference.kind}:${reference.entityId}`) ?? null
      : null;
    const directEntityTitle = directReference
      ? directEntityNameByReference.get(`${directReference.kind}:${directReference.entityId}`) ?? null
      : null;
    const brandName = related.brandId
      ? brandNameById.get(related.brandId) ?? null
      : null;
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
          const resolvedName = preferredEntityName;
          return resolvedName
            ? `Change ${entityLabel}: ${resolvedName}`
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

async function fetchThreadDetail({
  threadId,
  setLoading,
  setThreadMessages,
  antdMessage,
  loadConversationErrorMessage,
}: {
  threadId: string;
  setLoading: LoadingSetter;
  setThreadMessages: React.Dispatch<React.SetStateAction<MessageRecord[]>>;
  antdMessage: ReturnType<typeof AntdApp.useApp>["message"];
  loadConversationErrorMessage: string;
}) {
  setLoading("messageDetail", true);
  try {
    const response = await fetchBackendWithAuth<{ data?: MessageRecord[] }>(
      "/user-message/detail",
      {
        method: "POST",
        body: JSON.stringify({
          id: threadId,
          offset: 0,
          num: 50,
          orderField: "timestamp",
          orderBy: "asc",
          getTotalCount: true,
        }),
      },
    );

    setThreadMessages(unwrapBackendData(response) ?? []);
  } catch (error) {
    console.error(error);
    antdMessage.error(loadConversationErrorMessage);
  } finally {
    setLoading("messageDetail", false);
  }
}

export function SettingsPageClient({
  initialTab,
  initialSelectedWatchItemId = null,
  initialSelectedWatchItemSubTab = null,
  watchOnly = false,
}: SettingsPageClientProps) {
  const { message: antdMessage } = AntdApp.useApp();
  const auth = useAuth();
  const { locale, setLocale } = useLocale();
  const commonMessages = getCommonMessages(locale);
  const settingsMessages = commonMessages.settings;
  const statsLoadErrorMessage = settingsMessages.statsLoadError;
  const watchListLoadErrorPrefix = settingsMessages.watchList.loadErrorPrefix;
  const loadThreadsErrorMessage = settingsMessages.messages.loadThreadsError;
  const loadConversationErrorMessage = settingsMessages.messages.loadConversationError;
  const sendSuccessMessage = settingsMessages.messages.sendSuccess;
  const sendErrorMessage = settingsMessages.messages.sendError;
  const postedNewsLoadErrorMessage = settingsMessages.postedNewsLoadError;
  const requestsLoadErrorMessage = settingsMessages.requests.loadError;
  const notificationsUpdatedMessage = settingsMessages.notificationsUpdated;
  const notificationsUpdateErrorMessage = settingsMessages.notificationsUpdateError;
  const profileFormMessages = settingsMessages.profileForm;
  const feedbackModalMessages = settingsMessages.feedbackModal;
  const deleteAccountModalMessages = settingsMessages.deleteAccountModal;
  const profile = asRecord(auth.profile);
  const profileId = getProfileId(profile);
  const canReviewRequests = canModerateEntities(profile);
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [actionScope, setActionScope] = React.useState<"user" | "admin">(
    initialTab === "request" || initialTab === "unpublished" || initialTab === "users" ? "admin" : "user",
  );
  const isAdminRequestView = canReviewRequests && actionScope === "admin";
  const selectedWatchItemId = initialSelectedWatchItemId ?? null;
  const selectedWatchItemSubTab = initialSelectedWatchItemSubTab ?? null;

  const [activities, setActivities] = React.useState<ActivityRecord[]>([]);
  const [watchNews, setWatchNews] = React.useState<EntityRecord[]>([]);
  const [watchItems, setWatchItems] = React.useState<EntityRecord[]>([]);
  const [watchBrands, setWatchBrands] = React.useState<EntityRecord[]>([]);
  const [watchSites, setWatchSites] = React.useState<EntityRecord[]>([]);
  const [threads, setThreads] = React.useState<MessageThread[]>([]);
  const [threadMessages, setThreadMessages] = React.useState<MessageRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = React.useState<string | null>(null);
  const [postedNews, setPostedNews] = React.useState<EntityRecord[]>([]);
  const [unpublishedEntities, setUnpublishedEntities] = React.useState<UnpublishedEntityRow[]>([]);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [adminUsers, setAdminUsers] = React.useState<AdminUserRecord[]>([]);
  const [adminUsersPagination, setAdminUsersPagination] = React.useState<AdminUsersPaginationState>({
    current: 1,
  });
  const [adminUsersSearchDraft, setAdminUsersSearchDraft] = React.useState("");
  const [adminUsersSearchQuery, setAdminUsersSearchQuery] = React.useState("");
  const [requestEditor, setRequestEditor] = React.useState<RequestEditorState | null>(null);
  const [adminEntityEditor, setAdminEntityEditor] = React.useState<AdminEntityEditorState | null>(null);
  const [requestActionId, setRequestActionId] = React.useState<string | null>(null);
  const [requestCommentDrafts, setRequestCommentDrafts] = React.useState<Record<string, string>>({});
  const [requestStatusFilters, setRequestStatusFilters] = React.useState<string[]>(["pending"]);
  const [userPermissionActionId, setUserPermissionActionId] = React.useState<string | null>(null);
  const [tabCounts, setTabCounts] = React.useState<Record<TabCountKey, number | null>>({
    news: null,
    item: null,
    brand: null,
    site: null,
    message: null,
    posted: null,
    request: null,
    unpublished: null,
    users: null,
  });
  const [threadText, setThreadText] = React.useState("");
  const [notificationOverride, setNotificationOverride] = React.useState<boolean | null>(null);
  const [tabLoading, setTabLoading] = React.useState<Record<string, boolean>>({});
  const [userTypes, setUserTypes] = React.useState<UserType[]>(FALLBACK_USER_TYPES);
  const [permissionOptions, setPermissionOptions] = React.useState<PermissionOption[]>([]);
  const [stateTaxes, setStateTaxes] = React.useState<StateTax[]>(FALLBACK_STATE_TAXES);
  const profileNotificationEnabled =
    profile?.notification === 1 || profile?.notification === "1" || profile?.notification === true;
  const emailVerified = readBooleanLike(profile, "email_verified");
  const notificationEnabled = notificationOverride ?? profileNotificationEnabled;
  const actorPermissionKind = classifyPermissionRecord(asRecord(profile?.Permission));
  const assignablePermissionOptions = permissionOptions.filter((option) => {
    if (actorPermissionKind === "admin") {
      return true;
    }

    const permissionKind = classifyPermissionRecord(option as unknown as Record<string, unknown>);
    return permissionKind === "user" || permissionKind === "prime_user" || permissionKind === "moderator";
  });
  const adminWorkflowNeedsAttention =
    canReviewRequests &&
    ((typeof tabCounts.request === "number" && tabCounts.request > 0) ||
      (typeof tabCounts.unpublished === "number" && tabCounts.unpublished > 0));
  const filteredRequests = React.useMemo(
    () =>
      requests.filter((request) => {
        if (requestStatusFilters.length === 0) {
          return true;
        }

        return requestStatusFilters.includes(normalizeRequestStatus(request.status));
      }),
    [requestStatusFilters, requests],
  );

  const profileName = readString(profile, "name") ?? "";
  const profileEmail = readString(profile, "email") ?? "";
  const profileSpecialOccupation = readString(profile, "type") ?? null;
  const profileState = readString(profile, "state") ?? null;
  const initialProfileFormState: ProfileFormState = {
    sourceKey: JSON.stringify([
      profileId,
      profileName,
      profileEmail,
      profileSpecialOccupation,
      profileState,
      buildOptionsKey(stateTaxes),
    ]),
    name: profileName,
    email: profileEmail,
    specialOccupation: profileSpecialOccupation,
    selectedState: normalizeStateValue(profileState, stateTaxes),
    dirty: false,
  };
  const [profileForm, setProfileForm] = React.useState<ProfileFormState>(initialProfileFormState);
  const currentProfileForm =
    profileForm.sourceKey === initialProfileFormState.sourceKey
      ? profileForm
      : initialProfileFormState;
  const {
    name,
    email,
    specialOccupation,
    selectedState,
  } = currentProfileForm;
  const nameChanged = name !== profileName;
  const [feedbackModalVisible, setFeedbackModalVisible] = React.useState(false);
  const [deleteAccountModalVisible, setDeleteAccountModalVisible] = React.useState(false);
  const [feedbackCategory, setFeedbackCategory] = React.useState("");
  const [feedbackContent, setFeedbackContent] = React.useState("");
  const [deleteReason, setDeleteReason] = React.useState("");
  const [profileUploadLoading, setProfileUploadLoading] = React.useState(false);
  const [nameSaveLoading, setNameSaveLoading] = React.useState(false);
  const profileUploadInputRef = React.useRef<HTMLInputElement | null>(null);
  const initializedActionScopeRef = React.useRef(false);
  
  const selectedWatchItem = selectedWatchItemId
    ? watchItems.find((item) => resolveEntityId(item) === selectedWatchItemId) ?? null
    : null;

  const selectedWatchItemPanel = selectedWatchItem ? (
    <div className="rounded-[1.25rem] border border-slate-100 bg-[#eef7fb] p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[#dff5f4]">
          {resolveEntityImage(selectedWatchItem) ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveEntityImage(selectedWatchItem)}
              alt={resolveEntityTitle(selectedWatchItem, "Selected item")}
              className="h-full w-full object-cover"
            />
            </>
          ) : (
            <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
              No image
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">
            {resolveEntityTitle(selectedWatchItem, "Selected item")}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {formatDate(resolveEntityDate(selectedWatchItem), locale) ?? ""}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <AppButtonLink href={`/item-detail/${encodeURIComponent(selectedWatchItemId ?? "")}`}>
              {settingsMessages.itemCta}
            </AppButtonLink>
            {selectedWatchItemSubTab ? (
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
                {selectedWatchItemSubTab}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const loadUnpublishedEntities = React.useEffectEvent(async () => {
    setLoading("unpublished", true);
    try {
      const queryBody = {
        offset: 0,
        num: 30,
        orderField: "created_at",
        orderBy: "desc",
        getTotalCount: true,
      };

      const [newsResponse, itemResponse, brandResponse, siteResponse, eventResponse] = await Promise.all([
        fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/news/list-unpublished", {
          method: "POST",
          body: JSON.stringify(queryBody),
        }),
        fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/item/list-unpublished", {
          method: "POST",
          body: JSON.stringify(queryBody),
        }),
        fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/brand/list-unpublished", {
          method: "POST",
          body: JSON.stringify(queryBody),
        }),
        fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/site/list-unpublished", {
          method: "POST",
          body: JSON.stringify(queryBody),
        }),
        fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/event/list-unpublished", {
          method: "POST",
          body: JSON.stringify(queryBody),
        }),
      ]);

      const rows: UnpublishedEntityRow[] = [
        ...(unwrapBackendData(newsResponse) ?? []).map((entity) => ({
          key: `news:${resolveEntityId(entity, "")}`,
          kind: "news" as const,
          entity,
        })),
        ...(unwrapBackendData(itemResponse) ?? []).map((entity) => ({
          key: `item:${resolveEntityId(entity, "")}`,
          kind: "item" as const,
          entity,
        })),
        ...(unwrapBackendData(brandResponse) ?? []).map((entity) => ({
          key: `brand:${resolveEntityId(entity, "")}`,
          kind: "brand" as const,
          entity,
        })),
        ...(unwrapBackendData(siteResponse) ?? []).map((entity) => ({
          key: `site:${resolveEntityId(entity, "")}`,
          kind: "site" as const,
          entity,
        })),
        ...(unwrapBackendData(eventResponse) ?? []).map((entity) => ({
          key: `event:${resolveEntityId(entity, "")}`,
          kind: "event" as const,
          entity,
        })),
      ].filter((row) => resolveEntityId(row.entity, ""));

      setUnpublishedEntities(rows);
      setTabCount("unpublished", rows.length);
    } catch (error) {
      console.error(error);
      antdMessage.error("We couldn't load unpublished entities.");
    } finally {
      setLoading("unpublished", false);
    }
  });

  const requestEditorModal = requestEditor ? (
    <Modal
      open
      title={requestEditor.request.display_title ?? requestEditor.request.title ?? "Request draft"}
      footer={null}
      width={1200}
      destroyOnHidden
      onCancel={() => setRequestEditor(null)}
    >
      {requestEditor.kind === "brand" ? (
        <BrandSavePageClient
          initialId={requestEditor.initialId}
          showIntro={false}
          onViewBrand={() => setRequestEditor(null)}
        />
      ) : requestEditor.kind === "item" ? (
        isAdminRequestView ? (
          <ItemSavePageClient
            initialType="item"
            initialId={requestEditor.initialId}
            initialDraft={requestEditor.draft}
            showIntro={false}
            onViewItem={() => setRequestEditor(null)}
            autoPublishOnCreate={!requestEditor.initialId}
            autoPublishOnUpdate={Boolean(requestEditor.initialId)}
          />
        ) : (
          <ItemSavePageClient
            initialType="item"
            initialDraft={requestEditor.draft}
            showIntro={false}
            submissionMode="request"
          />
        )
      ) : requestEditor.kind === "site" ? (
        isAdminRequestView ? (
          <SiteSavePageClient
            initialId={requestEditor.initialId}
            initialDraft={requestEditor.draft}
            showIntro={false}
            onViewSite={() => setRequestEditor(null)}
            autoPublishOnCreate={!requestEditor.initialId}
            autoPublishOnUpdate={Boolean(requestEditor.initialId)}
          />
        ) : (
          <SiteSavePageClient
            initialDraft={requestEditor.draft}
            showIntro={false}
            submissionMode="request"
          />
        )
      ) : (
        <NewsSavePageClient
          initialType="news"
          initialId={requestEditor.initialId ?? null}
          initialDraft={requestEditor.draft}
          showIntro={false}
        />
      )}
    </Modal>
  ) : null;

  function closeAdminEntityEditorAndRefreshUnpublished() {
    setAdminEntityEditor(null);
    void loadUnpublishedEntities();
  }

  const adminEntityEditorModal = adminEntityEditor ? (
    <Modal
      open
      title={adminEntityEditor.entityTitle}
      footer={null}
      width={1200}
      destroyOnHidden
      onCancel={() => setAdminEntityEditor(null)}
    >
      {adminEntityEditor.kind === "item" ? (
        <ItemSavePageClient
          initialType="item"
          initialId={adminEntityEditor.entityId}
          showIntro={false}
          submitActionLabel="Publish"
          onViewItem={closeAdminEntityEditorAndRefreshUnpublished}
        />
      ) : adminEntityEditor.kind === "site" ? (
        <SiteSavePageClient
          initialId={adminEntityEditor.entityId}
          showIntro={false}
          submitActionLabel="Publish"
          onSubmitted={closeAdminEntityEditorAndRefreshUnpublished}
          onViewSite={closeAdminEntityEditorAndRefreshUnpublished}
        />
      ) : adminEntityEditor.kind === "brand" ? (
        <BrandSavePageClient
          initialId={adminEntityEditor.entityId}
          showIntro={false}
          submitActionLabel="Publish"
          onSubmitted={closeAdminEntityEditorAndRefreshUnpublished}
          onViewBrand={closeAdminEntityEditorAndRefreshUnpublished}
        />
      ) : adminEntityEditor.kind === "event" ? (
        <EventCreatePanel
          embedded
          initialId={adminEntityEditor.entityId}
          showIntro={false}
          submitActionLabel="Publish"
          onSubmitted={closeAdminEntityEditorAndRefreshUnpublished}
        />
      ) : (
        <NewsSavePageClient
          initialType="news"
          initialId={adminEntityEditor.entityId}
          showIntro={false}
          submitActionLabel="Publish"
          onViewNews={closeAdminEntityEditorAndRefreshUnpublished}
        />
      )}
    </Modal>
  ) : null;

  const targetState = stateTaxes.find((r) => r.pkey === selectedState);
  function updateProfileForm(updater: (current: ProfileFormState) => ProfileFormState) {
    setProfileForm((current) => {
      const base =
        current.sourceKey === initialProfileFormState.sourceKey
          ? current
          : initialProfileFormState;
      return updater(base);
    });
  }

  function setTabCount(key: TabCountKey, count: number | null) {
    setTabCounts((current) => (
      current[key] === count
        ? current
        : { ...current, [key]: count }
    ));
  }

  function setLoading(key: string, next: boolean) {
    setTabLoading((current) => ({ ...current, [key]: next }));
  }

  const loadStats = React.useEffectEvent(async () => {
    if (!profileId) {
      return;
    }

    setLoading("stats", true);
    try {
      const activityResponse = await fetchBackendWithAuth<{ data?: ActivityRecord[] }>("/user/activities", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 20,
          orderField: "timestamp",
          orderBy: "desc",
          getTotalCount: true,
          id: profileId,
        }),
      });

      setActivities(unwrapBackendData(activityResponse) ?? []);
    } catch (error) {
      console.error(error);
      antdMessage.error(statsLoadErrorMessage);
    } finally {
      setLoading("stats", false);
    }
  });

  const loadWatchList = React.useEffectEvent(async (key: "news" | "item" | "brand" | "site") => {
    const endpointMap = {
      news: "/user-watch/watch-news",
      item: "/user-watch/watch-item",
      brand: "/user-watch/watch-brand",
      site: "/user-watch/watch-site",
    } as const;

    setLoading(key, true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<EntityRecord[]>>(
        endpointMap[key],
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: key === "news" ? 12 : 24,
            orderField: key === "news" ? "created_at" : "updated_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );

      const items = unwrapBackendData(response) ?? [];
      setTabCount(key, readTotalCount(response) ?? items.length);
      if (key === "news") setWatchNews(items);
      if (key === "item") setWatchItems(items);
      if (key === "brand") setWatchBrands(items);
      if (key === "site") setWatchSites(items);
    } catch (error) {
      console.error(error);
      antdMessage.error(`${watchListLoadErrorPrefix} ${key}.`);
    } finally {
      setLoading(key, false);
    }
  });

  const loadMessages = React.useEffectEvent(async () => {
    setLoading("message", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: MessageThread[] }>(
        "/user-message/threads",
      );
      const nextThreads = unwrapBackendData(response) ?? [];
      setThreads(nextThreads);
      setTabCount("message", nextThreads.length);
      if (!selectedThreadId && nextThreads[0]?.pkey) {
        setSelectedThreadId(nextThreads[0].pkey);
      }
    } catch (error) {
      console.error(error);
      antdMessage.error(loadThreadsErrorMessage);
    } finally {
      setLoading("message", false);
    }
  });

  const loadPostedNews = React.useEffectEvent(async () => {
    setLoading("posted", true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<EntityRecord[]>>(
        "/user/posted-news",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 20,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );
      const nextPostedNews = unwrapBackendData(response) ?? [];
      setPostedNews(nextPostedNews);
      setTabCount("posted", readTotalCount(response) ?? nextPostedNews.length);
    } catch (error) {
      console.error(error);
      antdMessage.error(postedNewsLoadErrorMessage);
    } finally {
      setLoading("posted", false);
    }
  });

  const loadRequests = React.useEffectEvent(async () => {
    setLoading("request", true);
    try {
      const requestPath = isAdminRequestView ? "/admin/requests" : "/request/get";
      const response = await fetchBackendWithAuth<CountResponse<RequestRecord[]>>(
        requestPath,
      );
      const rawRequests = unwrapBackendData(response) ?? [];
      const nextRequests = await enrichRequestsWithEntityNames(rawRequests);
      setRequests(nextRequests);
      setTabCount("request", readTotalCount(response) ?? nextRequests.length);
    } catch (error) {
      console.error(error);
      antdMessage.error(requestsLoadErrorMessage);
    } finally {
      setLoading("request", false);
    }
  });

  const loadAdminUsers = React.useEffectEvent(async () => {
    if (!canReviewRequests) {
      setAdminUsers([]);
      return;
    }

    setLoading("users", true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<AdminUserRecord[]>>("/user/list", {
        method: "POST",
        body: JSON.stringify({
          offset: (adminUsersPagination.current - 1) * 10,
          num: 10,
          orderField: "last_signed_in_time",
          orderBy: "desc",
          getTotalCount: true,
          search: adminUsersSearchQuery,
        }),
      });

      const nextUsers = unwrapBackendData(response) ?? [];
      setAdminUsers(nextUsers);
      setTabCount("users", readTotalCount(response) ?? nextUsers.length);
    } catch (error) {
      console.error(error);
      antdMessage.error("We couldn't load users.");
    } finally {
      setLoading("users", false);
    }
  });

  async function handleUserPermissionChange(
    user: AdminUserRecord,
    nextPermissionPkey: string,
  ) {
    setUserPermissionActionId(user.pkey);
    try {
      await fetchBackendWithAuth(
        `/user/permission/${encodeURIComponent(user.pkey)}/${encodeURIComponent(nextPermissionPkey)}`,
      );
      antdMessage.success("User permission updated.");
      await loadAdminUsers();
    } catch (error) {
      console.error(error);
      antdMessage.error("We couldn't update that user permission.");
    } finally {
      setUserPermissionActionId(null);
    }
  }

  async function handleReviewRequestAction(
    request: RequestRecord,
    status: "accepted" | "denied",
    successMessage: string,
  ) {
    const comment =
      requestCommentDrafts[request.pkey] ??
      request.reviewer_comment ??
      "";

    setRequestActionId(request.pkey);
    try {
      await fetchBackendWithAuth("/admin/complete-request", {
        method: "POST",
        body: JSON.stringify({
          pkey: request.pkey,
          status,
          comment,
        }),
      });
      antdMessage.success(successMessage);
      await loadRequests();
    } catch (error) {
      console.error(error);
      antdMessage.error("We couldn't update that request.");
    } finally {
      setRequestActionId(null);
    }
  }

  async function handleSaveReviewerComment(request: RequestRecord) {
    const comment =
      requestCommentDrafts[request.pkey] ??
      request.reviewer_comment ??
      "";

    setRequestActionId(request.pkey);
    try {
      await fetchBackendWithAuth("/admin/save-request-comment", {
        method: "POST",
        body: JSON.stringify({
          pkey: request.pkey,
          comment,
        }),
      });
      antdMessage.success("Reviewer comment saved.");
      await loadRequests();
    } catch (error) {
      console.error(error);
      antdMessage.error("We couldn't save that reviewer comment.");
    } finally {
      setRequestActionId(null);
    }
  }

  async function openRequestEditor(record: RequestRecord) {
    if (record.display_type === "brand") {
      const initialId = resolveRequestEditorInitialId(record, "brand");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(
          "This brand request is missing the existing brand id. Please resubmit it from the brand editor.",
        );
        return;
      }
      setRequestEditor({
        kind: "brand",
        request: record,
        initialId,
      });
      return;
    }

    if (record.display_type === "item") {
      const initialId = resolveRequestEditorInitialId(record, "item");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(
          "This item request is missing the existing item id. Please resubmit it from the item editor.",
        );
        return;
      }
      setRequestEditor({
        kind: "item",
        request: record,
        draft: buildItemRequestDraft(record),
        initialId,
      });
      return;
    }

    if (record.display_type === "site") {
      const initialId = resolveRequestEditorInitialId(record, "site");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(
          "This site request is missing the existing site id. Please resubmit it from the site editor.",
        );
        return;
      }
      setRequestEditor({
        kind: "site",
        request: record,
        draft: buildSiteRequestDraft(record),
        initialId,
      });
      return;
    }

    if (record.display_type === "news") {
      const initialId = resolveRequestEditorInitialId(record, "news");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(
          "This news request is missing the existing news id. Please resubmit it from the news editor.",
        );
        return;
      }
      setRequestEditor({
        kind: "news",
        request: record,
        draft: buildNewsRequestDraft(record),
        initialId,
      });
    }
  }

  React.useEffect(() => {
    const timeoutId = window.setTimeout(async () => {
      try {
        const [userTypeResponse, stateTaxResponse, permissionResponse] = await Promise.all([
          fetchBackendWithAuth<{ data?: UserType[] }>("/user-type/"),
          fetchBackendWithAuth<{ data?: StateTax[] }>("/state-sales-tax/"),
          canReviewRequests
            ? fetchBackendWithAuth<{ data?: PermissionOption[] }>("/permission/")
            : Promise.resolve({ data: [] as PermissionOption[] }),
        ]);

        const nextUserTypes = unwrapBackendData(userTypeResponse);
        const nextStateTaxes = unwrapBackendData(stateTaxResponse);
        const nextPermissions = unwrapBackendData(permissionResponse);

        if (nextUserTypes?.length) {
          setUserTypes(nextUserTypes);
        }

        if (nextStateTaxes?.length) {
          setStateTaxes(nextStateTaxes);
        }

        if (nextPermissions?.length) {
          setPermissionOptions(nextPermissions);
        }
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [canReviewRequests]);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        if (!canReviewRequests || actionScope === "user") {
          const [
            watchNewsResponse,
            watchItemResponse,
            watchBrandResponse,
            watchSiteResponse,
            postedNewsResponse,
            messageThreadsResponse,
            requestsResponse,
          ] = await Promise.all([
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-news", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-item", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "updated_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-brand", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "updated_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-site", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "updated_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user/posted-news", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<{ data?: MessageThread[] }>("/user-message/threads"),
            fetchBackendWithAuth<CountResponse<RequestRecord[]>>("/request/get"),
          ]);

          setTabCount(
            "news",
            readTotalCount(watchNewsResponse) ?? unwrapBackendData(watchNewsResponse)?.length ?? 0,
          );
          setTabCount(
            "item",
            readTotalCount(watchItemResponse) ?? unwrapBackendData(watchItemResponse)?.length ?? 0,
          );
          setTabCount(
            "brand",
            readTotalCount(watchBrandResponse) ?? unwrapBackendData(watchBrandResponse)?.length ?? 0,
          );
          setTabCount(
            "site",
            readTotalCount(watchSiteResponse) ?? unwrapBackendData(watchSiteResponse)?.length ?? 0,
          );
          setTabCount(
            "posted",
            readTotalCount(postedNewsResponse) ?? unwrapBackendData(postedNewsResponse)?.length ?? 0,
          );
          setTabCount("message", unwrapBackendData(messageThreadsResponse)?.length ?? 0);
          setTabCount(
            "request",
            readTotalCount(requestsResponse) ?? unwrapBackendData(requestsResponse)?.length ?? 0,
          );
        } else {
          const [
            requestsResponse,
            usersResponse,
            unpublishedNewsResponse,
            unpublishedItemResponse,
            unpublishedBrandResponse,
            unpublishedSiteResponse,
            unpublishedEventResponse,
          ] = await Promise.all([
            fetchBackendWithAuth<CountResponse<RequestRecord[]>>("/admin/requests"),
            fetchBackendWithAuth<CountResponse<AdminUserRecord[]>>("/user/list", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "last_signed_in_time",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/news/list-unpublished", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/item/list-unpublished", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/brand/list-unpublished", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/site/list-unpublished", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
            fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/event/list-unpublished", {
              method: "POST",
              body: JSON.stringify({
                offset: 0,
                num: 1,
                orderField: "created_at",
                orderBy: "desc",
                getTotalCount: true,
              }),
            }),
          ]);

          setTabCount(
            "request",
            readTotalCount(requestsResponse) ?? unwrapBackendData(requestsResponse)?.length ?? 0,
          );
          setTabCount(
            "users",
            readTotalCount(usersResponse) ?? unwrapBackendData(usersResponse)?.length ?? 0,
          );
          setTabCount(
            "unpublished",
            (readTotalCount(unpublishedNewsResponse) ?? unwrapBackendData(unpublishedNewsResponse)?.length ?? 0) +
              (readTotalCount(unpublishedItemResponse) ?? unwrapBackendData(unpublishedItemResponse)?.length ?? 0) +
              (readTotalCount(unpublishedBrandResponse) ?? unwrapBackendData(unpublishedBrandResponse)?.length ?? 0) +
              (readTotalCount(unpublishedSiteResponse) ?? unwrapBackendData(unpublishedSiteResponse)?.length ?? 0) +
              (readTotalCount(unpublishedEventResponse) ?? unwrapBackendData(unpublishedEventResponse)?.length ?? 0),
          );
        }
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [actionScope, canReviewRequests, profileId]);

  React.useEffect(() => {
    if (selectedThreadId) {
      const timeoutId = window.setTimeout(() => {
        void fetchThreadDetail({
          threadId: selectedThreadId,
          setLoading,
          setThreadMessages,
          antdMessage,
          loadConversationErrorMessage,
        });
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [loadConversationErrorMessage, antdMessage, selectedThreadId]);

  async function saveNotification(checked: boolean) {
    setNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          notification: checked ? 1 : 0,
        }),
      });
      antdMessage.success(notificationsUpdatedMessage);
    } catch (error) {
      console.error(error);
      setNotificationOverride(null);
      antdMessage.error(notificationsUpdateErrorMessage);
    }
  }

  const saveLocale = React.useCallback(
    (nextLocale: SupportedLocale) => {
      setLocale(nextLocale);
      antdMessage.success(getCommonMessages(nextLocale).settings.languageUpdated);
    },
    [antdMessage, setLocale],
  );

  async function sendMessage() {
    if (!selectedThreadId || !threadText.trim()) {
      return;
    }

    try {
      await fetchBackendWithAuth("/user-message/post", {
        method: "POST",
        body: JSON.stringify({
          id: selectedThreadId,
          content: threadText,
        }),
      });
      setThreadText("");
      void fetchThreadDetail({
        threadId: selectedThreadId,
        setLoading,
        setThreadMessages,
        antdMessage,
        loadConversationErrorMessage,
      });
      antdMessage.success(sendSuccessMessage);
    } catch (error) {
      console.error(error);
      antdMessage.error(sendErrorMessage);
    }
  }

  async function saveProfilePatch(
    payload: Record<string, unknown>,
    rollback?: () => void,
  ) {
    try {
      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      antdMessage.success(settingsMessages.profileUpdated);
    } catch (error) {
      console.error(error);
      rollback?.();
      antdMessage.error(settingsMessages.profileUpdateFailed);
    }
  }

  async function handleNameSave() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      antdMessage.error(settingsMessages.nameRequired);
      return;
    }

    setNameSaveLoading(true);

    try {
      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: trimmedName,
        }),
      });
      await auth.refreshProfile();
      antdMessage.success(settingsMessages.profileUpdated);
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.profileUpdateFailed);
    } finally {
      setNameSaveLoading(false);
    }
  }

  function handleNameDiscard() {
    updateProfileForm((current) => ({
      ...current,
      name: profileName,
      dirty: false,
    }));
  }

  async function handleProfileImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    const isSupportedType =
      file.type === "image/jpeg" || file.type === "image/png";
    if (!isSupportedType) {
      antdMessage.error(settingsMessages.imageTypeError);
      return;
    }

    const isUnderLimit = file.size / 1024 / 1024 < 2;
    if (!isUnderLimit) {
      antdMessage.error(settingsMessages.imageSizeError);
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension) {
      antdMessage.error(settingsMessages.imageExtensionError);
      return;
    }

    setProfileUploadLoading(true);

    try {
      const uploadUrlResponse = await fetchBackendWithAuth<UploadUrlResponse>(
        "/user/profile-image-upload-url",
        {
          method: "POST",
          body: JSON.stringify({
            image: {
              extension,
              filetype: file.type,
            },
          }),
        },
      );

      const uploadUrl = unwrapBackendData(uploadUrlResponse);
      if (!uploadUrl) {
        throw new Error(settingsMessages.imageUploadUrlError);
      }

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        mode: "cors",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error(`${uploadResponse.status} ${uploadResponse.statusText}`);
      }

      const publicUrl = new URL(uploadUrl);
      const profileImageUrl = `${publicUrl.protocol}//${publicUrl.host}${publicUrl.pathname}`;

      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify({
          icon: profileImageUrl,
        }),
      });

      await auth.refreshProfile();
      antdMessage.success(settingsMessages.imageUpdated);
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.imageUpdateFailed);
    } finally {
      setProfileUploadLoading(false);
    }
  }

  function handleFeedbackSubmit() {
    // Submit feedback via API
    fetchBackendWithAuth("/request/feedback", {
      method: "POST",
      body: JSON.stringify({
        category: feedbackCategory,
        feedback: feedbackContent,
      }),
    }).then(() => {
      antdMessage.info(feedbackModalMessages.success, 3000);
      setFeedbackModalVisible(false);
      setFeedbackCategory("");
      setFeedbackContent("");
    }).catch(() => {
      antdMessage.info(feedbackModalMessages.failure, 3000);
    });
  }

  function handleDeleteAccountSubmit() {
    // Submit delete account request via API
    fetchBackendWithAuth("/request/delete-account", {
      method: "POST",
      body: JSON.stringify({
        reason: deleteReason,
      }),
    }).then(() => {
      antdMessage.info(deleteAccountModalMessages.success, 5000);
      setDeleteAccountModalVisible(false);
      setDeleteReason("");
    }).catch(() => {
      antdMessage.info(deleteAccountModalMessages.failure, 3000);
    });
  }

function handleNewsletterToggle(e: CheckboxChangeEvent) {
  // Update newsletter preference
  fetchBackendWithAuth("/user/newsletter", {
    method: "PUT",
    body: JSON.stringify({ newsletter: e.target.checked ? 1 : 0 }),
  }).catch(console.error);
}

  const statsGrid = (
    <SettingsStatsPanel
      activities={activities}
      locale={locale}
      loading={Boolean(tabLoading.stats)}
      settingsMessages={settingsMessages}
      formatDate={formatDate}
    />
  );

  const messageTab = (
    <SettingsMessagesPanel
      loading={Boolean(tabLoading.message)}
      threads={threads}
      selectedThreadId={selectedThreadId}
      setSelectedThreadId={setSelectedThreadId}
      threadMessages={threadMessages}
      profileId={profileId}
      threadText={threadText}
      setThreadText={setThreadText}
      onSendMessage={() => void sendMessage()}
      locale={locale}
      settingsMessages={settingsMessages}
      formatDate={formatDate}
    />
  );

  // Profile settings content - from legacy
  const profileSettings = (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Left column: Avatar and member info */}
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="flex flex-col items-center gap-3">
              <input
                ref={profileUploadInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(event) => void handleProfileImageSelection(event)}
              />
              <button
                type="button"
                onClick={() => profileUploadInputRef.current?.click()}
                className="group relative h-48 w-48 cursor-pointer overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.06)] transition hover:border-[#9dd8d8]"
              >
                {readString(profile, "icon") ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={readString(profile, "icon") ?? ""}
                      alt={readString(profile, "name") ?? "Profile image"}
                      className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-20"
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(180deg,#ffffff,#eef8f8)] transition-opacity duration-300 group-hover:opacity-20">
                    <Avatar size={120}>
                      {(readString(profile, "name") ?? readString(profile, "email") ?? "U").charAt(0).toUpperCase()}
                    </Avatar>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 flex cursor-pointer flex-col items-center justify-center bg-white/70 text-[#007c83] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <PlusOutlined className="text-2xl" />
                  <span className="mt-3 text-sm font-semibold">{settingsMessages.uploadModify}</span>
                </div>

                {profileUploadLoading ? (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/90 text-sm font-semibold text-[#007c83]">
                    {settingsMessages.uploading}
                  </div>
                ) : null}
              </button>
              <p className="text-center text-xs text-slate-500">
                {settingsMessages.imageUploadHint}
              </p>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-slate-600">
              {settingsMessages.memberSince}: <strong>{formatDate(readString(profile, "created_at"), locale, { month: "short", year: "numeric" })}</strong>
            </p>
          <div className="mt-2 space-y-2">
            <div>
              <Tag color={emailVerified ? "success" : "error"}>
                {emailVerified ? settingsMessages.emailVerified : settingsMessages.emailNotVerified}
              </Tag>
            </div>
            <div className="text-left text-sm text-slate-600">
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.provider}:</span>
                <span className="ml-2">{readString(profile, "provider") ?? settingsMessages.providerUnknown}</span>
              </div>
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.permission}:</span>
                <span className="ml-2">{readString(asRecord(profile?.Permission), "name") ?? settingsMessages.permissionUser}</span>
              </div>
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.lastSignedIn}:</span>
                <span className="ml-2">
                  {formatDate(readString(profile, "last_signed_in_time"), locale, { dateStyle: "long" }) ?? settingsMessages.unknownDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Right column: Profile form */}
        <div className="flex h-full flex-col">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Name input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.name}
                  <Tooltip title={profileFormMessages.nameTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <div className="flex items-center gap-2">
                  <Input 
                    value={name}
                    onChange={(e) => {
                      updateProfileForm((current) => ({
                        ...current,
                        name: e.target.value,
                        dirty: true,
                      }));
                    }}
                    placeholder={profileFormMessages.namePlaceholder}
                  />
                  {nameChanged ? (
                    <>
                      <Button
                        type="primary"
                        size="small"
                        icon={<CheckOutlined />}
                        loading={nameSaveLoading}
                        onClick={() => void handleNameSave()}
                      />
                      <Button
                        size="small"
                        icon={<CloseOutlined />}
                        disabled={nameSaveLoading}
                        onClick={handleNameDiscard}
                      />
                    </>
                  ) : null}
                </div>
              </div>

              {/* Email input (disabled) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.email}
                  <Tooltip title={profileFormMessages.emailTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Input value={email} disabled />
              </div>

              {/* Special Occupation */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.occupation}
                  <Tooltip title={profileFormMessages.occupationTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Select 
                  value={specialOccupation}
                  onChange={(value) => {
                    const previousValue = specialOccupation;
                    const nextValue = value ?? null;
                    updateProfileForm((current) => ({
                      ...current,
                      specialOccupation: nextValue,
                    }));
                    void saveProfilePatch(
                      { type: nextValue },
                      () => {
                        updateProfileForm((current) => ({
                          ...current,
                          specialOccupation: previousValue,
                        }));
                      },
                    );
                  }}
                  allowClear
                  placeholder={profileFormMessages.occupationPlaceholder}
                  className="w-full"
                  style={{ minHeight: '42px' }}
                >
                  {userTypes.map((type) => (
                    <Select.Option key={type.pkey} value={type.pkey}>{type.name ?? type.pkey}</Select.Option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Language select */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {settingsMessages.language}
                  <Tooltip title={profileFormMessages.languageTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Select<SupportedLocale>
                  value={locale}
                  onChange={saveLocale}
                  className="w-full"
                  style={{ minHeight: '42px' }}
                  options={SUPPORTED_LOCALES.map((entry) => ({
                    value: entry.value,
                    label: entry.label,
                  }))}
                />
              </div>

              {/* Include Sales Tax */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {profileFormMessages.includeTax}
                  <Tooltip title={
                    <div>
                      <p>{profileFormMessages.includeTaxTooltip}</p>
                      {selectedState && targetState && (
                        <div className="mt-2">
                          <strong>{targetState.name}:</strong>
                          <table className="mt-1 text-xs">
                            <tbody>
                              <tr>
                                <td>{profileFormMessages.stateTax}:</td>
                                <td>{targetState.state_rate}%</td>
                              </tr>
                              <tr>
                                <td>{profileFormMessages.avgLocal}:</td>
                                <td>{targetState.average_local_rate}%</td>
                              </tr>
                              <tr>
                                <td>{profileFormMessages.total}:</td>
                                <td>{(targetState.state_rate + targetState.average_local_rate)}%</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  }>
                    <InfoCircleOutlined className="ml-1 cursor-help text-slate-400" />
                  </Tooltip>
                </label>
                <Select
                  value={selectedState}
                  onChange={(value) => {
                    const previousSelectedState = selectedState;
                    const nextValue = value ?? null;
                    updateProfileForm((current) => ({
                      ...current,
                      selectedState: nextValue,
                    }));
                    void saveProfilePatch(
                      { state: nextValue },
                      () => {
                        updateProfileForm((current) => ({
                          ...current,
                          selectedState: previousSelectedState,
                        }));
                      },
                    );
                  }}
                  allowClear
                  placeholder={profileFormMessages.selectState}
                  className="w-full"
                  style={{ minHeight: "42px" }}
                >
                  {stateTaxes.map((state) => (
                    <Select.Option key={state.pkey} value={state.pkey}>{state.name ?? state.pkey}</Select.Option>
                  ))}
                </Select>
              </div>

              <div className="flex items-end">
                <div className="flex min-h-[42px] w-full items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <Checkbox onChange={handleNewsletterToggle} className="whitespace-nowrap">
                    <span className="whitespace-nowrap">{settingsMessages.newsletter}</span>
                  </Checkbox>
                </div>
              </div>
            </div>

          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="md:col-span-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex min-h-[42px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <Switch
                      checked={notificationEnabled}
                      checkedChildren={settingsMessages.on}
                      onChange={(checked) => void saveNotification(checked)}
                      className="settings-switch"
                      unCheckedChildren={settingsMessages.off}
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {settingsMessages.notifications}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#b8dddd] bg-[#e8f6f6] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                  <Button danger onClick={() => setDeleteAccountModalVisible(true)}>
                    {settingsMessages.actions.deleteAccount}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 lg:mt-auto lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center">
            <div />
            {!watchOnly && canReviewRequests ? (
              <div
                className="justify-self-center inline-flex rounded-[1rem] border border-[#d9eeee] bg-[#f7fbfb] p-1"
              >
                <button
                  type="button"
                  onClick={() => setActionScope("user")}
                  className={[
                    "cursor-pointer rounded-[0.8rem] px-4 py-2 text-sm font-medium transition",
                    actionScope === "user"
                      ? "bg-white text-[#007c83] shadow-sm"
                      : "text-slate-600 hover:text-slate-900",
                  ].join(" ")}
                >
                  Personal panel
                </button>
                <button
                  type="button"
                  onClick={() => setActionScope("admin")}
                  className={[
                    "relative cursor-pointer rounded-[0.8rem] px-4 py-2 text-sm font-medium transition",
                    actionScope === "admin"
                      ? "bg-white text-[#007c83] shadow-sm"
                      : adminWorkflowNeedsAttention
                        ? "bg-[#fff7e6] text-[#9a6700] hover:text-[#7c5200]"
                        : "text-slate-600 hover:text-slate-900",
                  ].join(" ")}
                >
                  {adminWorkflowNeedsAttention ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[0.8rem] border border-[#f59e0b] animate-pulse"
                    />
                  ) : null}
                  <span className="relative z-10">Admin workflow</span>
                </button>
              </div>
            ) : (
              <div />
            )}
            <div className="flex justify-center lg:justify-end">
              <AppButtonLink
                href="/logout"
                size="large"
                className="!h-12 !rounded-xl px-6 text-base font-semibold"
              >
                {settingsMessages.logout}
              </AppButtonLink>
            </div>
          </div>

        </div>
      </div>
    </div>
  );

  const tabItems = watchOnly
    ? [
        {
          key: "news",
          label: formatTabLabel(settingsMessages.watchTabs.news, tabCounts.news),
          children: (
            <SettingsEntityListPanel
              kind="news"
              items={watchNews}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "item",
          label: formatTabLabel(settingsMessages.watchTabs.item, tabCounts.item),
          children: (
            <div className="space-y-6">
              {selectedWatchItemPanel}
              <SettingsEntityListPanel
                kind="item"
                items={watchItems}
                locale={locale}
                settingsMessages={settingsMessages}
                formatDate={formatDate}
              />
            </div>
          ),
        },
        {
          key: "brand",
          label: formatTabLabel(settingsMessages.watchTabs.brand, tabCounts.brand),
          children: (
            <SettingsEntityListPanel
              kind="brand"
              items={watchBrands}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "site",
          label: formatTabLabel(settingsMessages.watchTabs.site, tabCounts.site),
          children: (
            <SettingsEntityListPanel
              kind="site"
              items={watchSites}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
      ]
    : [
        { key: "stats", label: settingsMessages.fullTabs.stats, children: statsGrid },
        {
          key: "news",
          label: formatTabLabel(settingsMessages.fullTabs.news, tabCounts.news),
          children: (
            <SettingsEntityListPanel
              kind="news"
              items={watchNews}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "item",
          label: formatTabLabel(settingsMessages.fullTabs.item, tabCounts.item),
          children: (
            <div className="space-y-6">
              {selectedWatchItemPanel}
              <SettingsEntityListPanel
                kind="item"
                items={watchItems}
                locale={locale}
                settingsMessages={settingsMessages}
                formatDate={formatDate}
              />
            </div>
          ),
        },
        {
          key: "brand",
          label: formatTabLabel(settingsMessages.fullTabs.brand, tabCounts.brand),
          children: (
            <SettingsEntityListPanel
              kind="brand"
              items={watchBrands}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "site",
          label: formatTabLabel(settingsMessages.fullTabs.site, tabCounts.site),
          children: (
            <SettingsEntityListPanel
              kind="site"
              items={watchSites}
              locale={locale}
              settingsMessages={settingsMessages}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "message",
          label: formatTabLabel(settingsMessages.fullTabs.message, tabCounts.message),
          children: messageTab,
        },
        {
          key: "posted",
          label: formatTabLabel(settingsMessages.fullTabs.posted, tabCounts.posted),
          children: (
            <SettingsPostedNewsTable
              items={postedNews}
              locale={locale}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "unpublished",
          label: formatTabLabel("Pending publish", tabCounts.unpublished),
          children: (
            <SettingsUnpublishedEntitiesPanel
              loading={tabLoading.unpublished}
              items={unpublishedEntities}
              locale={locale}
              formatDate={formatDate}
              totalCount={tabCounts.unpublished}
              renderEntityCreator={renderEntityCreator}
              onSelectEntity={(record) => {
                const entityId = resolveEntityId(record.entity, "");
                if (!entityId) {
                  return;
                }

                setAdminEntityEditor({
                  kind: record.kind,
                  entityId,
                  entityTitle: resolveEntityTitle(record.entity, "Unpublished entity"),
                });
              }}
            />
          ),
        },
        {
          key: "request",
          label: formatTabLabel(isAdminRequestView ? "Other requests" : "Requests", tabCounts.request),
          children: (
            <SettingsRequestsPanel
              loading={tabLoading.request}
              requests={filteredRequests}
              settingsMessages={settingsMessages}
              isAdminRequestView={isAdminRequestView}
              requestStatusFilters={requestStatusFilters}
              setRequestStatusFilters={setRequestStatusFilters}
              formatRequestTitle={(record) => record.display_title ?? formatRequestDisplayTitle(record, settingsMessages)}
              buildRequestHref={buildRequestEntityHref}
              canOpenRequestDraftEditor={canOpenRequestDraftEditor}
              onOpenRequestEditor={openRequestEditor}
              renderRequestOwner={(record) =>
                isAdminRequestView
                  ? renderRequestSubmitter(record, "Unknown")
                  : renderRequestReviewer(record, NO_REVIEWER_LABEL)
              }
              formatRequestStatus={(record) => formatRequestStatusLabel(record, settingsMessages)}
              requestActionId={requestActionId}
              requestCommentDrafts={requestCommentDrafts}
              onRequestCommentDraftChange={(requestId, value) => {
                setRequestCommentDrafts((current) => ({
                  ...current,
                  [requestId]: value,
                }));
              }}
              onReviewRequestAction={handleReviewRequestAction}
              onSaveReviewerComment={handleSaveReviewerComment}
            />
          ),
        },
        {
          key: "users",
          label: formatTabLabel("Users", tabCounts.users),
          children: (
            <SettingsUsersPanel
              loading={tabLoading.users}
              users={adminUsers}
              locale={locale}
              formatDate={formatDate}
              searchDraft={adminUsersSearchDraft}
              onSearchDraftChange={setAdminUsersSearchDraft}
              onSearch={(value) => {
                setAdminUsersPagination({ current: 1 });
                setAdminUsersSearchDraft(value);
                setAdminUsersSearchQuery(value.trim());
              }}
              currentPage={adminUsersPagination.current}
              totalUsers={tabCounts.users ?? adminUsers.length}
              permissionFilters={permissionOptions.map((option) => ({
                text: resolvePermissionDisplayName(option as unknown as Record<string, unknown>, "User"),
                value: classifyPermissionRecord(option as unknown as Record<string, unknown>),
              }))}
              resolvePermissionLabel={resolvePermissionDisplayName}
              resolveCurrentPermissionPkey={(record) => {
                const currentPermission = asRecord(record.Permission);
                return (
                  readString(currentPermission, "pkey") ??
                  permissionOptions.find(
                    (option) =>
                      readString(option as unknown as Record<string, unknown>, "type") ===
                      readString(currentPermission, "type"),
                  )?.pkey ??
                  null
                );
              }}
              isPermissionChangeDisabled={(record) => {
                const currentPermission = asRecord(record.Permission);
                const targetPermissionKind = classifyPermissionRecord(currentPermission);
                return (
                  userPermissionActionId === record.pkey ||
                  record.pkey === profileId ||
                  (actorPermissionKind === "moderator" && targetPermissionKind === "admin")
                );
              }}
              permissionActionId={userPermissionActionId}
              permissionOptions={assignablePermissionOptions}
              onPermissionChange={handleUserPermissionChange}
              onPageChange={(page) => {
                setAdminUsersPagination({ current: page });
              }}
              resolvePermissionFilterValue={(record) =>
                classifyPermissionRecord(asRecord(record.Permission))
              }
            />
          ),
        },
      ];

  const adminTabKeys = new Set(["unpublished", "users"]);
  const currentUserTabItems = tabItems.filter((tab) => !adminTabKeys.has(tab.key));
  const adminTabItems = tabItems.filter((tab) => adminTabKeys.has(tab.key) || tab.key === "request");
  const visibleTabItems =
    watchOnly
      ? tabItems
      : canReviewRequests
        ? actionScope === "admin"
          ? adminTabItems
          : currentUserTabItems
        : currentUserTabItems;
  const resolvedActiveTab = visibleTabItems.some((tab) => tab.key === activeTab)
    ? activeTab
    : (visibleTabItems[0]?.key ?? activeTab);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (resolvedActiveTab === "stats") void loadStats();
      if (resolvedActiveTab === "news") void loadWatchList("news");
      if (resolvedActiveTab === "item") void loadWatchList("item");
      if (resolvedActiveTab === "brand") void loadWatchList("brand");
      if (resolvedActiveTab === "site") void loadWatchList("site");
      if (resolvedActiveTab === "message") void loadMessages();
      if (resolvedActiveTab === "posted") void loadPostedNews();
      if (resolvedActiveTab === "request") void loadRequests();
      if (resolvedActiveTab === "unpublished") void loadUnpublishedEntities();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [actionScope, profileId, resolvedActiveTab]);

  React.useEffect(() => {
    if (initializedActionScopeRef.current) {
      return;
    }

    if (watchOnly) {
      initializedActionScopeRef.current = true;
      return;
    }

    if (!canReviewRequests) {
      return;
    }

    initializedActionScopeRef.current = true;
    const timeoutId = window.setTimeout(() => {
      setActionScope("admin");
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [canReviewRequests, watchOnly]);

  React.useEffect(() => {
    if (resolvedActiveTab !== "users") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void loadAdminUsers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [adminUsersPagination, adminUsersSearchQuery, resolvedActiveTab]);

  React.useEffect(() => {
    if (resolvedActiveTab !== "users") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      const trimmed = adminUsersSearchDraft.trim();
      setAdminUsersPagination((current) => (
        current.current === 1 ? current : { current: 1 }
      ));
      setAdminUsersSearchQuery((current) => (current === trimmed ? current : trimmed));
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [adminUsersSearchDraft, resolvedActiveTab]);

  // Feedback modal
  const feedbackModal = (
    <Modal
      open={feedbackModalVisible}
      onCancel={() => setFeedbackModalVisible(false)}
      onOk={handleFeedbackSubmit}
      title={feedbackModalMessages.title}
    >
      <div className="space-y-4 pt-2">
        <div>
          <label className="block text-sm font-medium mb-1">{feedbackModalMessages.category}</label>
          <Select 
            value={feedbackCategory}
            onChange={setFeedbackCategory}
            placeholder={feedbackModalMessages.categoryPlaceholder}
            style={{ width: '100%' }}
          >
            <Select.Option value="suggestion">{feedbackModalMessages.suggestion}</Select.Option>
            <Select.Option value="bug">{feedbackModalMessages.bug}</Select.Option>
            <Select.Option value="enhancement">{feedbackModalMessages.enhancement}</Select.Option>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{feedbackModalMessages.feedback}</label>
          <Input.TextArea 
            value={feedbackContent}
            onChange={(e) => setFeedbackContent(e.target.value)}
            placeholder={feedbackModalMessages.feedbackPlaceholder}
            rows={10}
          />
        </div>
      </div>
    </Modal>
  );

  // Delete account modal
  const deleteAccountModal = (
    <Modal
      open={deleteAccountModalVisible}
      onCancel={() => setDeleteAccountModalVisible(false)}
      onOk={handleDeleteAccountSubmit}
      title={deleteAccountModalMessages.title}
    >
      <div className="space-y-4 pt-2">
        <h3 className="text-center text-base">{deleteAccountModalMessages.prompt}</h3>
        <Select 
          value={deleteReason}
          onChange={setDeleteReason}
          placeholder={deleteAccountModalMessages.placeholder}
          style={{ width: '100%' }}
        >
          <Select.Option value="no longer using stingymouse">{deleteAccountModalMessages.noLongerUsing}</Select.Option>
          <Select.Option value="concern of privacy">{deleteAccountModalMessages.privacyConcern}</Select.Option>
          <Select.Option value="others">{deleteAccountModalMessages.others}</Select.Option>
        </Select>
      </div>
    </Modal>
  );

  return (
    <section className="space-y-8">
      {(watchOnly || auth.profile || auth.loading) ? (
        <PageIntro
          eyebrow={watchOnly ? settingsMessages.watchEyebrow : settingsMessages.introTitle}
          title={watchOnly ? settingsMessages.watchTitle : undefined}
          description={watchOnly ? settingsMessages.watchDescription : undefined}
          subtitle={
            !watchOnly && auth.profile ? profileSettings : null
          }
        />
      ) : null}

      {!auth.profile && !auth.loading ? (
        <SettingsSignInPrompt settingsMessages={settingsMessages} />
      ) : auth.loading ? (
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white px-6 py-10 text-sm text-slate-600 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          {settingsMessages.loading}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          {/* Vertical Tab Navigation */}
          <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe]">
            <nav className="flex flex-col">
              {visibleTabItems.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={[
                    "flex items-center gap-2 border-b border-transparent px-4 py-3 text-left transition-last",
                    resolvedActiveTab === tab.key
                      ? "border-[#1890ff] bg-white text-[#1890ff] shadow-sm"
                      : "hover:border-slate-200 hover:bg-white/50 text-slate-700",
                  ].join(" ")}
                >
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            {visibleTabItems.find((tab) => tab.key === resolvedActiveTab)?.children}
          </div>
        </div>
      )}

      {/* Modals */}
      {requestEditorModal}
      {adminEntityEditorModal}
      {feedbackModal}
      {deleteAccountModal}
    </section>
  );
}
