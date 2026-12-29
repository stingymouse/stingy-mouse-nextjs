import * as React from "react";

import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";

export type NotificationKind =
  | "news"
  | "item"
  | "brand"
  | "site"
  | "site_news"
  | "user"
  | "price_alert"
  | "request";

export type NotificationStatusFilter = "unread" | "read" | "all";

export type NotificationRecord = {
  id: string;
  kind: string;
  entityId: string;
  title: string;
  message?: string | null;
  payload?: Record<string, unknown> | null;
  createdAt?: string | null;
  readAt?: string | null;
};

export type NotificationSnapshot = {
  notifications: NotificationRecord[];
  dismissedIds: string[];
  loaded: boolean;
};

const READ_STORAGE_KEY = "StingyMouse-notifications-read";

const DETAIL_ROUTES: Record<NotificationKind, string> = {
  news: "/news-detail",
  item: "/item-detail",
  brand: "/brand-detail",
  site: "/site-detail",
  site_news: "/site-detail",
  user: "/user",
  // price_alert resolves via payload.itemPkey before this table is used;
  // the entry keeps the Record total and is a sane fallback.
  price_alert: "/item-detail",
  // request resolves to /admin-panel/request or /user-panel/request below.
  request: "/user-panel/request",
};

export function resolveNotificationHref(notification: NotificationRecord) {
  // Price alerts are filed against the watched item but carry richer links
  // in their payload; fall back to entity_id when the payload is absent.
  if (notification.kind === "price_alert") {
    const itemPkey =
      typeof notification.payload?.itemPkey === "string" &&
      notification.payload.itemPkey
        ? notification.payload.itemPkey
        : notification.entityId;
    return itemPkey
      ? `/item-detail/${encodeURIComponent(itemPkey)}`
      : null;
  }

  if (notification.kind === "site_news") {
    const newsKey =
      typeof notification.payload?.newsKey === "string" &&
      notification.payload.newsKey.trim()
        ? notification.payload.newsKey.trim()
        : null;
    if (newsKey) {
      return `/news-detail/${encodeURIComponent(newsKey)}`;
    }
    const siteId =
      typeof notification.payload?.siteId === "string" &&
      notification.payload.siteId.trim()
        ? notification.payload.siteId.trim()
        : notification.entityId;
    return siteId ? `/site-detail/${encodeURIComponent(siteId)}` : null;
  }

  if (notification.kind === "request") {
    return notification.payload?.action === "created"
      ? "/admin-panel/request"
      : "/user-panel/request";
  }

  const base = DETAIL_ROUTES[notification.kind as NotificationKind];
  if (!base || !notification.entityId) {
    return null;
  }

  return `${base}/${encodeURIComponent(notification.entityId)}`;
}

function normalizeRecord(raw: unknown): NotificationRecord | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const id = typeof record.pkey === "string" ? record.pkey : null;
  const kind = typeof record.kind === "string" ? record.kind : null;
  const entityId =
    typeof record.entity_id === "string"
      ? record.entity_id
      : typeof record.entityId === "string"
        ? record.entityId
        : null;
  const title = typeof record.title === "string" ? record.title : null;

  if (!id || !kind || !entityId || !title) {
    return null;
  }

  return {
    id,
    kind,
    entityId,
    title,
    message: typeof record.message === "string" ? record.message : null,
    payload:
      record.payload && typeof record.payload === "object" && !Array.isArray(record.payload)
        ? (record.payload as Record<string, unknown>)
        : null,
    createdAt:
      typeof record.created_at === "string"
        ? record.created_at
        : typeof record.createdAt === "string"
          ? record.createdAt
          : null,
    readAt:
      typeof record.read_at === "string"
        ? record.read_at
        : typeof record.readAt === "string"
          ? record.readAt
          : null,
  };
}

function readDismissedIds(): string[] {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(READ_STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

function persistDismissedIds(dismissedIds: string[]) {
  try {
    window.localStorage.setItem(
      READ_STORAGE_KEY,
      JSON.stringify(dismissedIds),
    );
  } catch {
    // Storage can be unavailable (private mode); dismissal still works in memory.
  }
}

const EMPTY_SNAPSHOT: NotificationSnapshot = {
  notifications: [],
  dismissedIds: [],
  loaded: false,
};

let snapshot: NotificationSnapshot = EMPTY_SNAPSHOT;
let loadInFlight: Promise<void> | null = null;
let notificationEpoch = 0;
const listeners = new Set<() => void>();

function emitChange(next: NotificationSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function getNotificationSnapshot() {
  return snapshot;
}

export function resetNotifications() {
  notificationEpoch += 1;
  loadInFlight = null;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(READ_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable; memory reset still clears cross-account state.
  }
  emitChange(EMPTY_SNAPSHOT);
}

export function subscribeToNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function fetchNotificationsFromBackend(): Promise<void> {
  const requestEpoch = notificationEpoch;
  loadInFlight = (async () => {
    let notifications: NotificationRecord[] = [];

    try {
      const response = await fetchBackendWithAuth<
        unknown[] | { data?: unknown[] } | null
      >("/notification/list");
      const data = unwrapBackendData<Array<unknown>>(response);

      if (Array.isArray(data)) {
        notifications = data
          .map(normalizeRecord)
          .filter((record): record is NotificationRecord => Boolean(record));
      }
    } catch {
      // Placeholder backend or outage: behave like "no notifications".
      notifications = [];
    }

    if (requestEpoch !== notificationEpoch) {
      return;
    }

    emitChange({
      notifications,
      dismissedIds: readDismissedIds(),
      loaded: true,
    });
    loadInFlight = null;
  })();

  return loadInFlight;
}

export async function ensureNotificationsLoaded(): Promise<void> {
  if (snapshot.loaded || loadInFlight) {
    return loadInFlight ?? Promise.resolve();
  }

  return fetchNotificationsFromBackend();
}

export async function refreshNotifications(): Promise<void> {
  if (loadInFlight) {
    await loadInFlight;
  }

  return fetchNotificationsFromBackend();
}

export async function fetchNotificationHistory(
  status: Exclude<NotificationStatusFilter, "unread">,
): Promise<NotificationRecord[]> {
  try {
    const response = await fetchBackendWithAuth<
      unknown[] | { data?: unknown[] } | null
    >(`/notification/list?status=${encodeURIComponent(status)}`);
    const data = unwrapBackendData<Array<unknown>>(response);
    if (!Array.isArray(data)) {
      return [];
    }
    return data
      .map(normalizeRecord)
      .filter((record): record is NotificationRecord => Boolean(record));
  } catch {
    return [];
  }
}

export function dismissNotification(id: string) {
  if (snapshot.dismissedIds.includes(id)) {
    return;
  }

  const dismissedIds = [...snapshot.dismissedIds, id];
  emitChange({ ...snapshot, dismissedIds });
  persistDismissedIds(dismissedIds);

  void fetchBackendWithAuth(`/notification/read/${encodeURIComponent(id)}`, {
    method: "PUT",
  }).catch(() => {
    // Read-state persistence lives server-side once backend #42 lands.
  });
}

export function dismissNotificationsByEntity(kind: string, entityId: string) {
  if (!kind || !entityId) {
    return;
  }

  const visible = selectVisibleNotifications(snapshot);
  for (const notification of visible) {
    if (notification.kind === kind && notification.entityId === entityId) {
      dismissNotification(notification.id);
    }
  }
}

/**
 * Marks every unread notification read server-side and clears the local
 * list. Optimistic: the snapshot empties immediately; a failed request is
 * non-fatal because the server list refills on the next load.
 */
export async function markAllNotificationsRead(): Promise<void> {
  emitChange({ ...snapshot, notifications: [] });

  try {
    await fetchBackendWithAuth("/notification/read-all", { method: "POST" });
  } catch {
    // Server-side mark-all failed; the next reload will re-fetch whatever
    // is still unread.
  }
}

/**
 * Small human badge for price alerts, e.g. "-12.5%" or "-$5.00", derived
 * from the alert payload. Returns null when no discount info is present.
 */
export function formatPriceAlertBadge(
  notification: NotificationRecord,
): string | null {
  if (notification.kind !== "price_alert") {
    return null;
  }

  const payload = notification.payload;
  const discount = typeof payload?.discount === "number" ? payload.discount : null;
  if (discount === null || discount <= 0) {
    return null;
  }

  const criteriaType =
    typeof payload?.criteriaType === "string" ? payload.criteriaType : "";
  return criteriaType.indexOf("percent") !== -1
    ? `-${discount.toFixed(1)}%`
    : `-$${discount.toFixed(2)}`;
}

export function selectVisibleNotifications(current: NotificationSnapshot) {
  if (!current.loaded) {
    return [];
  }

  const dismissed = new Set(current.dismissedIds);
  return current.notifications.filter((notification) => !dismissed.has(notification.id));
}

export function useNotifications(enabled: boolean) {
  const current = React.useSyncExternalStore(
    subscribeToNotifications,
    getNotificationSnapshot,
    () => EMPTY_SNAPSHOT,
  );

  React.useEffect(() => {
    if (enabled) {
      void ensureNotificationsLoaded();
    }
  }, [enabled]);

  const visible = selectVisibleNotifications(current);

  return {
    notifications: visible,
    unreadCount: visible.length,
    loaded: current.loaded,
  };
}