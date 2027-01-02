import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("notifications store", () => {
  const originalBackendOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.clear();
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://test-backend";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalBackendOrigin;
    vi.unstubAllGlobals();
  });

  async function loadStore() {
    return await import("./notifications");
  }

  function jsonResponse(status: number, body: unknown) {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: vi.fn().mockResolvedValue(body),
    };
  }

  it("loads, normalizes, and exposes notifications with resolved hrefs", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          {
            pkey: "n-1",
            kind: "news",
            entity_id: "e-1",
            title: "New deal",
            created_at: "2026-01-02T03:04:05Z",
          },
          { pkey: "bad", kind: "news" },
        ],
      }),
    );
    const store = await loadStore();

    await store.ensureNotificationsLoaded();

    const snapshot = store.getNotificationSnapshot();
    expect(snapshot.loaded).toBe(true);
    expect(snapshot.notifications).toHaveLength(1);
    expect(store.resolveNotificationHref(snapshot.notifications[0])).toBe(
      "/news-detail/e-1",
    );
    expect(store.selectVisibleNotifications(snapshot)).toHaveLength(1);
  });

  it("persists dismissals, filters them out, and reports the read mark", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          { pkey: "n-1", kind: "item", entity_id: "e-1", title: "Price drop" },
          { pkey: "n-2", kind: "site", entity_id: "e-2", title: "New site" },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();

    store.dismissNotification("n-1");

    expect(store.selectVisibleNotifications(store.getNotificationSnapshot())).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem("StingyMouse-notifications-read") ?? "[]")).toEqual([
      "n-1",
    ]);
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://test-backend/notification/read/n-1",
        expect.objectContaining({ method: "PUT" }),
      );
    });
  });

  it("restores dismissed ids from localStorage on load", async () => {
    window.localStorage.setItem(
      "StingyMouse-notifications-read",
      JSON.stringify(["n-2"]),
    );
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          { pkey: "n-1", kind: "item", entity_id: "e-1", title: "Price drop" },
          { pkey: "n-2", kind: "site", entity_id: "e-2", title: "New site" },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();

    expect(store.selectVisibleNotifications(store.getNotificationSnapshot())).toHaveLength(1);
  });

  it("degrades to an empty list when the endpoint is unavailable", async () => {
    fetchMock.mockResolvedValue(jsonResponse(501, {}));
    const store = await loadStore();

    await store.ensureNotificationsLoaded();

    const snapshot = store.getNotificationSnapshot();
    expect(snapshot.loaded).toBe(true);
    expect(store.selectVisibleNotifications(snapshot)).toHaveLength(0);
  });

  it("maps known kinds to detail routes and rejects unknown ones", async () => {
    const store = await loadStore();

    expect(
      store.resolveNotificationHref({
        id: "1",
        kind: "brand",
        entityId: "b 1",
        title: "t",
      }),
    ).toBe("/brand-detail/b%201");
    expect(
      store.resolveNotificationHref({
        id: "1",
        kind: "user",
        entityId: "u-9",
        title: "t",
      }),
    ).toBe("/user/u-9");
    expect(
      store.resolveNotificationHref({
        id: "2",
        kind: "request",
        entityId: "req-1",
        title: "New request",
        payload: { requestId: "req-1", action: "created" },
      }),
    ).toBe("/admin-panel/request");
    expect(
      store.resolveNotificationHref({
        id: "3",
        kind: "request",
        entityId: "req-1",
        title: "Request accepted",
        payload: { requestId: "req-1", action: "completed", status: "accepted" },
      }),
    ).toBe("/user-panel/request");
    expect(
      store.resolveNotificationHref({
        id: "1",
        kind: "event",
        entityId: "e-1",
        title: "t",
      }),
    ).toBeNull();
  });

  it("routes price alerts to the item detail via payload with entity fallback", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          {
            pkey: "n-pa",
            kind: "price_alert",
            entity_id: "item-fallback",
            title: "Price update: Hat",
            message: "$42.50 at Acme · Nike",
            payload: { itemPkey: "item-payload", discount: 12.5, criteriaType: "percentlast" },
            created_at: "2026-01-02T03:04:05Z",
          },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();

    const snapshot = store.getNotificationSnapshot();
    const [alert] = snapshot.notifications;
    expect(alert.kind).toBe("price_alert");
    expect(alert.payload).toMatchObject({ itemPkey: "item-payload", discount: 12.5 });
    expect(store.resolveNotificationHref(alert)).toBe("/item-detail/item-payload");

    expect(
      store.resolveNotificationHref({
        id: "1",
        kind: "price_alert",
        entityId: "item-only",
        title: "t",
        payload: null,
      }),
    ).toBe("/item-detail/item-only");
  });

  it("formats price alert badges per criteria and hides non-discount rows", async () => {
    const store = await loadStore();

    expect(
      store.formatPriceAlertBadge({
        id: "1",
        kind: "price_alert",
        entityId: "i-1",
        title: "t",
        payload: { discount: 12.5, criteriaType: "percentlast" },
      }),
    ).toBe("-12.5%");

    expect(
      store.formatPriceAlertBadge({
        id: "2",
        kind: "price_alert",
        entityId: "i-1",
        title: "t",
        payload: { discount: 5, criteriaType: "dollarlowest" },
      }),
    ).toBe("-$5.00");

    expect(
      store.formatPriceAlertBadge({
        id: "3",
        kind: "price_alert",
        entityId: "i-1",
        title: "t",
        payload: { discount: 0, criteriaType: "any" },
      }),
    ).toBeNull();

    expect(
      store.formatPriceAlertBadge({
        id: "4",
        kind: "user",
        entityId: "u-1",
        title: "t",
        payload: { discount: 9 },
      }),
    ).toBeNull();
  });

  it("marks all notifications read server-side and clears the local list", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          { pkey: "n-1", kind: "item", entity_id: "e-1", title: "One" },
          { pkey: "n-2", kind: "site", entity_id: "e-2", title: "Two" },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();
    expect(store.selectVisibleNotifications(store.getNotificationSnapshot())).toHaveLength(2);

    fetchMock.mockResolvedValue(jsonResponse(200, { data: { marked: 2 } }));
    await store.markAllNotificationsRead();

    expect(store.selectVisibleNotifications(store.getNotificationSnapshot())).toHaveLength(0);
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://test-backend/notification/read-all",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("routes site_news notifications to news detail when payload.newsKey exists and site detail otherwise", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          {
            pkey: "n-sn-1",
            kind: "site_news",
            entity_id: "site-1",
            title: "Site news update",
            payload: { newsKey: "news-42", siteKey: "site-1" },
          },
          {
            pkey: "n-sn-2",
            kind: "site_news",
            entity_id: "site-2",
            title: "Site digest",
            payload: null,
          },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();

    const snapshot = store.getNotificationSnapshot();
    expect(snapshot.notifications).toHaveLength(2);
    expect(store.resolveNotificationHref(snapshot.notifications[0])).toBe(
      "/news-detail/news-42",
    );
    expect(store.resolveNotificationHref(snapshot.notifications[1])).toBe(
      "/site-detail/site-2",
    );
  });

  it("resets notifications state and clears localStorage on account switch or sign-out", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          { pkey: "n-1", kind: "item", entity_id: "e-1", title: "One" },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();
    store.dismissNotification("n-1");

    expect(window.localStorage.getItem("StingyMouse-notifications-read")).toBeTruthy();

    store.resetNotifications();

    const snapshot = store.getNotificationSnapshot();
    expect(snapshot.loaded).toBe(false);
    expect(snapshot.notifications).toEqual([]);
    expect(window.localStorage.getItem("StingyMouse-notifications-read")).toBeNull();
  });

  it("ignores stale in-flight notification loads that resolve after resetNotifications", async () => {
    let resolveFetch!: (value: ReturnType<typeof jsonResponse>) => void;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<ReturnType<typeof jsonResponse>>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const store = await loadStore();
    const pending = store.ensureNotificationsLoaded();
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    // Account signs out before the previous user's request settles
    store.resetNotifications();

    resolveFetch(
      jsonResponse(200, {
        data: [{ pkey: "stale-1", kind: "item", entity_id: "e-1", title: "Stale user alert" }],
      }),
    );
    await pending;

    const snapshot = store.getNotificationSnapshot();
    expect(snapshot.loaded).toBe(false);
    expect(snapshot.notifications).toEqual([]);
  });

  it("dismisses unread notifications matching a specific kind and entityId", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: [
          { pkey: "n-msg-1", kind: "user", entity_id: "peer-1", title: "New message from Peer 1" },
          { pkey: "n-msg-2", kind: "user", entity_id: "peer-2", title: "New message from Peer 2" },
          { pkey: "n-item-1", kind: "item", entity_id: "peer-1", title: "Item published" },
        ],
      }),
    );
    const store = await loadStore();
    await store.ensureNotificationsLoaded();

    store.dismissNotificationsByEntity("user", "peer-1");

    const remaining = store.selectVisibleNotifications(store.getNotificationSnapshot());
    expect(remaining.map((entry) => entry.id)).toEqual(["n-msg-2", "n-item-1"]);
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://test-backend/notification/read/n-msg-1",
        expect.objectContaining({ method: "PUT" }),
      );
    });
  });
});