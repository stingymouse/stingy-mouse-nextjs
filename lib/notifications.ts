import * as React from "react";

import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";

export type NotificationKind = "news" | "item" | "brand" | "site" | "user";

export type NotificationRecord = {
  id: string;
  kind: string;
  entityId: string;
  title: string;
  message?: string | null;
  createdAt?: string | null;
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
  user: "/user",
};

export function resolveNotificationHref(notification: NotificationRecord) {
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
    createdAt:
      typeof record.created_at === "string"
        ? record.created_at
        : typeof record.createdAt === "string"
          ? record.createdAt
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
const listeners = new Set<() => void>();

function emitChange(next: NotificationSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function getNotificationSnapshot() {
  return snapshot;
}

export function subscribeToNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function ensureNotificationsLoaded(): Promise<void> {
  if (snapshot.loaded || loadInFlight) {
    return loadInFlight ?? Promise.resolve();
  }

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

    emitChange({
      notifications,
      dismissedIds: readDismissedIds(),
      loaded: true,
    });
    loadInFlight = null;
  })();

  return loadInFlight;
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