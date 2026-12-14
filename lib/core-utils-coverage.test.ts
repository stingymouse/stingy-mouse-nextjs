import type { UploadFile } from "antd";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  initializeAppMock,
  getAppsMock,
  getAppMock,
  getAuthMock,
} = vi.hoisted(() => ({
  initializeAppMock: vi.fn(),
  getAppsMock: vi.fn(),
  getAppMock: vi.fn(),
  getAuthMock: vi.fn(),
}));

vi.mock("@firebase/app", () => ({
  initializeApp: (...args: unknown[]) => initializeAppMock(...args),
  getApps: () => getAppsMock(),
  getApp: () => getAppMock(),
}));

vi.mock("@firebase/auth", () => ({
  getAuth: (...args: unknown[]) => getAuthMock(...args),
}));

const FIREBASE_ENV_KEYS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID",
  "NEXT_PUBLIC_BACKEND_ORIGIN",
  "BACKEND_ORIGIN",
] as const;

type EnvSnapshot = Record<(typeof FIREBASE_ENV_KEYS)[number], string | undefined>;

function captureEnv(): EnvSnapshot {
  const snapshot = {} as EnvSnapshot;
  for (const key of FIREBASE_ENV_KEYS) {
    snapshot[key] = process.env[key];
  }
  return snapshot;
}

function restoreEnv(snapshot: EnvSnapshot) {
  for (const key of FIREBASE_ENV_KEYS) {
    if (snapshot[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = snapshot[key];
    }
  }
}

function setFullFirebaseEnv() {
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "test-api-key";
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "test.firebaseapp.com";
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "test-bucket";
  process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123456";
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
  process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = "G-TEST";
}

function clearFirebaseEnv() {
  for (const key of FIREBASE_ENV_KEYS) {
    if (key.startsWith("NEXT_PUBLIC_FIREBASE_")) {
      delete process.env[key];
    }
  }
}

function createOriginFile(type: string, name: string, uid: string) {
  const file = new File(["binary"], name, {
    type,
    lastModified: new Date("2026-06-01T00:00:00.000Z").getTime(),
  });

  return Object.assign(file, {
    uid,
    lastModifiedDate: new Date(file.lastModified),
  });
}

describe("core-utils-coverage", () => {
  let envSnapshot: EnvSnapshot;

  beforeEach(() => {
    envSnapshot = captureEnv();
    vi.resetModules();
    initializeAppMock.mockReset();
    getAppsMock.mockReset();
    getAppMock.mockReset();
    getAuthMock.mockReset();
  });

  afterEach(() => {
    restoreEnv(envSnapshot);
    vi.doUnmock("node:fs/promises");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("lib/metadata", () => {
    it("builds page metadata with default and custom descriptions", async () => {
      const { buildPageMetadata } = await import("./metadata");

      const defaultMeta = buildPageMetadata("Deals");
      expect(defaultMeta).toEqual({
        title: "Deals",
        description:
          "Track deals, compare historical pricing, watch items, and explore brand and store analytics on StingyMouse.",
        openGraph: {
          title: "Deals | StingyMouse",
          description:
            "Track deals, compare historical pricing, watch items, and explore brand and store analytics on StingyMouse.",
        },
      });

      const customMeta = buildPageMetadata("Search", "Custom description text");
      expect(customMeta).toEqual({
        title: "Search",
        description: "Custom description text",
        openGraph: {
          title: "Search | StingyMouse",
          description: "Custom description text",
        },
      });
    });

    it("builds entity metadata with pricing, prefix fallback, truncation, and images", async () => {
      const { buildEntityMetadata } = await import("./metadata");

      const nullMeta = buildEntityMetadata(null, "Fallback Entity");
      expect(nullMeta).toEqual({
        title: "Fallback Entity",
        description:
          "Fallback Entity on StingyMouse — pricing history, community ratings, and deal insights.",
        openGraph: {
          title: "Fallback Entity | StingyMouse",
          description:
            "Fallback Entity on StingyMouse — pricing history, community ratings, and deal insights.",
        },
      });

      const integerPriceMeta = buildEntityMetadata(
        {
          name: "Coffee Maker",
          description: "Compact brewer",
          image: "https://cdn.example.com/coffee.png",
        },
        "Item",
        { prefix: "Item", price: 120 },
      );
      expect(integerPriceMeta).toEqual({
        title: "Coffee Maker ($120)",
        description: "Compact brewer",
        openGraph: {
          title: "Coffee Maker ($120) | StingyMouse",
          description: "Compact brewer",
          images: [{ url: "https://cdn.example.com/coffee.png", alt: "Coffee Maker" }],
        },
      });

      const decimalPriceWithPrefixFallback = buildEntityMetadata(
        { title: "Headphones" },
        "Deal",
        { prefix: "Deal", price: 49.5 },
      );
      expect(decimalPriceWithPrefixFallback.title).toBe("Headphones ($49.50)");
      expect(decimalPriceWithPrefixFallback.description).toBe(
        "Deal: Headphones on StingyMouse — pricing history, community ratings, and deal insights.",
      );
      expect(decimalPriceWithPrefixFallback.openGraph).not.toHaveProperty("images");

      const longDescription = `   ${"Great deal summary ".repeat(20)}   `;
      const truncatedMeta = buildEntityMetadata(
        { title: "Long Summary Item", summary: longDescription },
        "Fallback",
        { price: Number.NaN },
      );
      expect(truncatedMeta.title).toBe("Long Summary Item");
      expect(typeof truncatedMeta.description).toBe("string");
      expect((truncatedMeta.description as string).length).toBeLessThanOrEqual(160);
      expect((truncatedMeta.description as string).endsWith("…")).toBe(true);
    });
  });

  describe("lib/policy-docs", () => {
    it("loads localized html when available, falls back when missing, and strips default privacy headers", async () => {
      const readFileMock = vi.fn();
      vi.doMock("node:fs/promises", () => ({
        readFile: readFileMock,
      }));

      const { loadStaticPolicyHtml } = await import("./policy-docs");

      // Localized file exists
      readFileMock.mockResolvedValueOnce("<h1>Política de Privacidad</h1><p>Contenido</p>");
      await expect(loadStaticPolicyHtml("PrivacyPolicy.0.1.html", "es")).resolves.toBe(
        "<h1>Política de Privacidad</h1><p>Contenido</p>",
      );
      expect(readFileMock).toHaveBeenCalledWith(
        expect.stringContaining("PrivacyPolicy.0.1.es.html"),
        "utf8",
      );

      // Localized file missing -> falls back to default file and strips heading/date
      readFileMock
        .mockRejectedValueOnce(new Error("ENOENT"))
        .mockResolvedValueOnce(
          "<h1>Privacy Policy</h1><p>Last updated: June 17, 2021</p><p>Body text</p>",
        );
      await expect(loadStaticPolicyHtml("PrivacyPolicy.0.1.html", "ja")).resolves.toBe(
        "<p>Body text</p>",
      );
      expect(readFileMock).toHaveBeenLastCalledWith(
        expect.stringContaining("PrivacyPolicy.0.1.html"),
        "utf8",
      );

      // English or omitted locale skips localized lookup
      readFileMock.mockResolvedValueOnce("<section>About StingyMouse</section>");
      await expect(loadStaticPolicyHtml("about.html", "en")).resolves.toBe(
        "<section>About StingyMouse</section>",
      );
      expect(readFileMock).toHaveBeenLastCalledWith(
        expect.stringContaining("about.html"),
        "utf8",
      );

      readFileMock.mockResolvedValueOnce("<section>Default</section>");
      await expect(loadStaticPolicyHtml("about.html")).resolves.toBe(
        "<section>Default</section>",
      );
    });
  });

  describe("lib/global-loading-events", () => {
    it("exposes event names, dispatches events on window, and no-ops when window is undefined", async () => {
      const loadingEvents = await import("./global-loading-events");

      expect(loadingEvents.getGlobalLoadingStartEventName()).toBe(
        "stingymouse:global-loading:start",
      );
      expect(loadingEvents.getGlobalLoadingStopEventName()).toBe(
        "stingymouse:global-loading:stop",
      );

      const startSpy = vi.fn();
      const stopSpy = vi.fn();
      window.addEventListener(loadingEvents.getGlobalLoadingStartEventName(), startSpy);
      window.addEventListener(loadingEvents.getGlobalLoadingStopEventName(), stopSpy);

      loadingEvents.startGlobalLoading();
      loadingEvents.stopGlobalLoading();

      expect(startSpy).toHaveBeenCalledTimes(1);
      expect(stopSpy).toHaveBeenCalledTimes(1);

      window.removeEventListener(loadingEvents.getGlobalLoadingStartEventName(), startSpy);
      window.removeEventListener(loadingEvents.getGlobalLoadingStopEventName(), stopSpy);

      vi.stubGlobal("window", undefined);
      expect(() => loadingEvents.startGlobalLoading()).not.toThrow();
      expect(() => loadingEvents.stopGlobalLoading()).not.toThrow();
    });
  });

  describe("lib/firebase-client", () => {
    it("returns null and false when Firebase env vars are missing", async () => {
      clearFirebaseEnv();
      const firebaseClient = await import("./firebase-client");

      expect(firebaseClient.isFirebaseConfigured()).toBe(false);
      expect(firebaseClient.getFirebaseApp()).toBeNull();
      expect(firebaseClient.getFirebaseAuth()).toBeNull();
      expect(initializeAppMock).not.toHaveBeenCalled();
      expect(getAuthMock).not.toHaveBeenCalled();
    });

    it("initializes a new app when none exist and reuses existing app otherwise", async () => {
      setFullFirebaseEnv();
      const fakeApp = { name: "[DEFAULT]" };
      const existingApp = { name: "[EXISTING]" };
      const fakeAuth = { currentUser: null };

      getAppsMock.mockReturnValueOnce([]).mockReturnValueOnce([existingApp]);
      initializeAppMock.mockReturnValue(fakeApp);
      getAppMock.mockReturnValue(existingApp);
      getAuthMock.mockReturnValue(fakeAuth);

      const firebaseClient = await import("./firebase-client");

      expect(firebaseClient.isFirebaseConfigured()).toBe(true);
      expect(firebaseClient.getFirebaseApp()).toBe(fakeApp);
      expect(initializeAppMock).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKey: "test-api-key",
          authDomain: "test.firebaseapp.com",
          projectId: "test-project",
          appId: "1:123:web:abc",
        }),
      );

      expect(firebaseClient.getFirebaseAuth()).toBe(fakeAuth);
      expect(getAppMock).toHaveBeenCalledTimes(1);
      expect(getAuthMock).toHaveBeenCalledWith(existingApp);
    });
  });

  describe("lib/auth-backend-client (uncovered branches)", () => {
    it("supports fetchAppApiWithAuth, BACKEND_ORIGIN fallback, and error payload edge cases", async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
      process.env.BACKEND_ORIGIN = "http://server-backend:7070/";
      setFullFirebaseEnv();

      const fakeApp = { name: "[DEFAULT]" };
      getAppsMock.mockReturnValue([fakeApp]);
      getAppMock.mockReturnValue(fakeApp);
      getAuthMock.mockReturnValue({ currentUser: null });

      const client = await import("./auth-backend-client");

      // Authenticated request with bearer token
      getAuthMock.mockReturnValueOnce({
        currentUser: {
          getIdToken: vi.fn().mockResolvedValue("bearer-token-1"),
        },
      });
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: { authed: true } }),
      });
      await expect(
        client.fetchBackendWithAuth<{ data: { authed: boolean } }>("/user/profile"),
      ).resolves.toEqual({ data: { authed: true } });
      const authedHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
      expect(authedHeaders.get("Authorization")).toBe("Bearer bearer-token-1");

      // fetchAppApiWithAuth without signed-in user
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      });
      await expect(
        client.fetchAppApiWithAuth<{ ok: boolean }>("/api/entity/1/published", {
          method: "PATCH",
          body: JSON.stringify({ kind: "news", published: true }),
        }),
      ).resolves.toEqual({ ok: true });
      const appHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
      expect(appHeaders.get("Authorization")).toBeNull();
      expect(appHeaders.get("Content-Type")).toBe("application/json");

      // Empty error response text -> null payload -> fallback message
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 502,
        statusText: "Bad Gateway",
        headers: new Headers(),
        text: vi.fn().mockResolvedValue("   "),
      });
      await expect(client.fetchBackendWithAuth("/empty-err")).rejects.toMatchObject({
        name: "BackendHttpError",
        status: 502,
        payload: null,
        message: "502 Bad Gateway",
      });

      // Invalid JSON with application/json header -> falls back to raw trimmed text
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
        headers: new Headers({ "content-type": "application/json; charset=utf-8" }),
        text: vi.fn().mockResolvedValue("  not-valid-json  "),
      });
      await expect(client.fetchBackendWithAuth("/bad-json")).rejects.toMatchObject({
        payload: "not-valid-json",
        message: "not-valid-json",
      });

      // Non-JSON plain text response
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: "Not Found",
        headers: new Headers({ "content-type": "text/plain" }),
        text: vi.fn().mockResolvedValue("Missing endpoint"),
      });
      await expect(client.fetchBackendWithAuth("/plain-err")).rejects.toMatchObject({
        payload: "Missing endpoint",
        message: "Missing endpoint",
      });

      // Payload with direct `error`, nested `data.message`, and empty/unrecognized payloads
      const directErr = new client.BackendHttpError({
        status: 400,
        statusText: "Bad Request",
        path: "/a",
        payload: { error: "DIRECT_ERROR" },
      });
      expect(client.getBackendErrorMessage(directErr, "fallback")).toBe("DIRECT_ERROR");

      const nestedDataMsg = new client.BackendHttpError({
        status: 400,
        statusText: "Bad Request",
        path: "/b",
        payload: { data: { message: "NESTED_MSG" } },
      });
      expect(client.getBackendErrorMessage(nestedDataMsg, "fallback")).toBe("NESTED_MSG");

      const noDataMsg = new client.BackendHttpError({
        status: 400,
        statusText: "Bad Request",
        path: "/c",
        payload: { data: { code: 123 } },
      });
      expect(client.getBackendErrorMessage(noDataMsg, "fallback")).toBe("fallback");

      const nonObjData = new client.BackendHttpError({
        status: 400,
        statusText: "Bad Request",
        path: "/d",
        payload: { data: "not-an-object" },
      });
      expect(client.getBackendErrorMessage(nonObjData, "fallback")).toBe("fallback");

      expect(client.getBackendErrorMessage(new Error("   "), "fallback")).toBe("fallback");
      expect(client.getBackendErrorMessage(new Error("boom"), "fallback")).toBe("boom");
      expect(client.getBackendErrorMessage({ raw: true }, "fallback")).toBe("fallback");
      expect(client.unwrapBackendData({ data: undefined })).toBeNull();
      expect(client.unwrapBackendData({ direct: 1 })).toEqual({ direct: 1 });
      expect(client.unwrapBackendData(null)).toBeNull();

      // Backend origin unset -> fetchBackendWithAuth returns null without calling fetch
      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
      delete process.env.BACKEND_ORIGIN;
      vi.resetModules();
      const unconfiguredClient = await import("./auth-backend-client");
      const callsBefore = fetchMock.mock.calls.length;
      await expect(unconfiguredClient.fetchBackendWithAuth("/user")).resolves.toBeNull();
      expect(fetchMock.mock.calls.length).toBe(callsBefore);
    });
  });

  describe("lib/entity-image-files (uncovered branches)", () => {
    it("covers fallback URL parsing, identity deduping, preview fallbacks, and upload edge cases", async () => {
      const fetchMock = vi.fn();
      const createObjectUrlMock = vi.fn().mockReturnValue("blob:fallback-preview");
      const originalCreateObjectUrl = URL.createObjectURL;

      vi.stubGlobal("fetch", fetchMock);
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        writable: true,
        value: createObjectUrlMock,
      });

      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080";
      clearFirebaseEnv();

      try {
        const imageFiles = await import("./entity-image-files");

        // toExternalUrlUploadFile & toRemoteUploadFile edge cases
        expect(imageFiles.toExternalUrlUploadFile(" https://cdn.example.com/pic.jpg ")).toMatchObject(
          {
            name: "pic.jpg",
            url: "https://cdn.example.com/pic.jpg",
          },
        );
        expect(imageFiles.toRemoteUploadFile("https://example.com/")).toMatchObject({
          uid: "remote-0-https://example.com/",
          name: "https://example.com/",
        });
        expect(imageFiles.toRemoteUploadFile("relative/path/pic.webp")).toMatchObject({
          uid: "remote-0-pic.webp",
          name: "pic.webp",
        });
        expect(imageFiles.toRemoteUploadFile("///")).toMatchObject({
          uid: "remote-0-///",
          name: "///",
        });

        // isHttpUrl invalid URL and http://
        expect(imageFiles.isHttpUrl("http://example.com/a.png")).toBe(true);
        expect(imageFiles.isHttpUrl("https://example.com/b.png")).toBe(true);
        expect(imageFiles.isHttpUrl("ftp://example.com/c.png")).toBe(false);
        expect(imageFiles.isHttpUrl("not a url")).toBe(false);

        // normalizeUploadFiles: duplicate url, thumb, local, fallback identity, maxCount slicing
        const localFile = createOriginFile("", "noext", "local-uid");
        const list: UploadFile[] = [
          { uid: "u1", name: "url", url: "https://cdn.example.com/1.png" },
          { uid: "u2", name: "url-dup", url: "https://cdn.example.com/1.png" },
          { uid: "t1", name: "thumb", thumbUrl: "data:image/png;base64,1" },
          { uid: "t2", name: "thumb-dup", thumbUrl: "data:image/png;base64,1" },
          { uid: "local-uid", name: "noext", originFileObj: localFile },
          { uid: "local-uid", name: "noext-dup", originFileObj: localFile },
          { uid: "f1", name: "fallback-only" },
          { uid: "f1", name: "fallback-only" },
        ];
        expect(imageFiles.normalizeUploadFiles(list)).toHaveLength(4);
        expect(imageFiles.normalizeUploadFiles(list, 0)).toHaveLength(4);
        expect(imageFiles.normalizeUploadFiles(list, 2)).toHaveLength(2);

        // buildPreviewImageUrls: missing uid fallbacks and unpreviewable entry filtered out
        expect(
          imageFiles.buildPreviewImageUrls([
            { uid: "", name: "r", url: "https://example.com/a.png" },
            { uid: "", name: "t", thumbUrl: "data:image/png;base64,2" },
            { uid: "", name: "l", originFileObj: localFile },
            { uid: "empty", name: "none" },
          ]),
        ).toEqual([
          { key: "remote-0", url: "https://example.com/a.png" },
          { key: "thumb-1", url: "data:image/png;base64,2" },
          { key: "local-2", url: "blob:fallback-preview", temporary: true },
        ]);

        // uploadManagedImages with only remote files -> no fetch calls
        await expect(
          imageFiles.uploadManagedImages({
            endpoint: "/item/upload-url",
            files: [{ uid: "r1", name: "r1", url: "https://cdn.example.com/1.png" }],
            uploadUrlError: "FAILED",
          }),
        ).resolves.toEqual(["https://cdn.example.com/1.png"]);
        expect(fetchMock).not.toHaveBeenCalled();

        // uploadManagedImages full success combining remote + uploaded local image
        const pngFile = createOriginFile("image/png", "photo.png", "u-png");
        fetchMock
          .mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValue({
              data: ["https://bucket.example.com/uploads/photo.png?X-Amz-Signature=abc"],
            }),
          })
          .mockResolvedValueOnce({
            ok: true,
            status: 200,
            statusText: "OK",
          });

        await expect(
          imageFiles.uploadManagedImages({
            endpoint: "/item/upload-url",
            files: [
              { uid: "r1", name: "existing.png", url: "https://cdn.example.com/existing.png" },
              { uid: "u-png", name: "photo.png", originFileObj: pngFile },
            ],
            uploadUrlError: "UPLOAD URL ERROR",
          }),
        ).resolves.toEqual([
          "https://cdn.example.com/existing.png",
          "https://bucket.example.com/uploads/photo.png",
        ]);

        // uploadManagedImages when PUT returns !ok
        fetchMock
          .mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValue({
              data: ["https://bucket.example.com/photo.png?sig=1"],
            }),
          })
          .mockResolvedValueOnce({
            ok: false,
            status: 403,
            statusText: "Forbidden",
          });

        await expect(
          imageFiles.uploadManagedImages({
            endpoint: "/item/upload-url",
            files: [{ uid: "u-png", name: "photo.png", originFileObj: pngFile }],
            uploadUrlError: "UPLOAD URL ERROR",
          }),
        ).rejects.toThrow("403 Forbidden");

        // uploadManagedImages when signedUrlResponse unwraps to null (backend origin unset)
        delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
        delete process.env.BACKEND_ORIGIN;
        vi.resetModules();
        const imageFilesNoBackend = await import("./entity-image-files");
        await expect(
          imageFilesNoBackend.uploadManagedImages({
            endpoint: "/item/upload-url",
            files: [{ uid: "u-png", name: "photo.png", originFileObj: pngFile }],
            uploadUrlError: "NO SIGNED URLS",
          }),
        ).rejects.toThrow("NO SIGNED URLS");
      } finally {
        Object.defineProperty(URL, "createObjectURL", {
          configurable: true,
          writable: true,
          value: originalCreateObjectUrl,
        });
      }
    });
  });

  describe("lib/entity-management (uncovered branches)", () => {
    it("covers null profiles, permissions, ownership, CRUD gates, and all entity labels", async () => {
      const mgmt = await import("./entity-management");

      expect(mgmt.readString({ title: "  Hello  " }, "title")).toBe("Hello");
      expect(mgmt.readString({ title: "   " }, "title")).toBeNull();
      expect(mgmt.readString(null, "title")).toBeNull();

      const userProfile = { pkey: "u1", Permission: { name: "Member" } };
      const primeProfile = { id: "u2", Permission: { pkey: "prime user" } };
      const modProfile = { uuid: "m1", Permission: { type: "moderator" } };
      const adminProfile = { pkey: "a1", Permission: { name: "Super Admin" } };

      expect(mgmt.getPermissionType(adminProfile)).toBe("admin");
      expect(mgmt.getPermissionType(modProfile)).toBe("moderator");
      expect(mgmt.getPermissionType(primeProfile)).toBe("prime_user");
      expect(mgmt.getPermissionType(userProfile)).toBe("user");
      expect(mgmt.getProfileEntityId(modProfile)).toBe("m1");

      expect(mgmt.resolveEntityOwnerId({ author_id: "u1" })).toBe("u1");
      expect(mgmt.resolveEntityOwnerId({ User: { uuid: "u2" } })).toBe("u2");
      expect(mgmt.resolveEntityOwnerId(null)).toBeNull();

      expect(mgmt.canCreateEntity("news", null)).toBe(false);
      expect(mgmt.canCreateEntity("news", userProfile)).toBe(true);
      expect(mgmt.canCreateEntity("brand", userProfile)).toBe(false);
      expect(mgmt.canCreateEntity("brand", modProfile)).toBe(true);

      expect(mgmt.canEditEntity("news", null, { author_id: "u1" })).toBe(false);
      expect(mgmt.canEditEntity("news", userProfile, { author_id: "u1" })).toBe(true);
      expect(mgmt.canEditEntity("news", primeProfile, { author_id: "u1" })).toBe(false);
      expect(mgmt.canEditEntity("item", userProfile, { user_id: "u1" })).toBe(false);
      expect(mgmt.canEditEntity("item", modProfile, { user_id: "u1" })).toBe(true);
      expect(mgmt.canDeleteEntity("brand", null, { pkey: "b1" })).toBe(false);
      expect(mgmt.canDeleteEntity("brand", adminProfile, { pkey: "b1" })).toBe(true);

      expect(mgmt.canModerateEntities(adminProfile)).toBe(true);
      expect(mgmt.canModerateEntities(userProfile)).toBe(false);
      expect(mgmt.isEntityOwner({ author_id: "u1" }, {})).toBe(false);

      expect(mgmt.getCreateEntityLabel("news")).toBe("news post");
      expect(mgmt.getCreateEntityLabel("item")).toBe("item");
      expect(mgmt.getCreateEntityLabel("site")).toBe("site");
      expect(mgmt.getCreateEntityLabel("brand")).toBe("brand");
      expect(mgmt.getCreateEntityLabel("event")).toBe("event");
      expect(mgmt.getCreateEntityLabel("unknown" as never)).toBe("record");
      expect(mgmt.getRequestTypeForEntityChange("news")).toBe("news");
      expect(mgmt.entityManagementListPath.event).toBe("/event-list");
    });
  });

  describe("lib/theme-tokens (uncovered branches)", () => {
    it("covers preference normalization, theme resolution, storage error handling, and SSR guards", async () => {
      const tokens = await import("./theme-tokens");

      expect(tokens.normalizeThemePreference("light")).toBe("light");
      expect(tokens.normalizeThemePreference("dark")).toBe("dark");
      expect(tokens.normalizeThemePreference("system")).toBe("system");
      expect(tokens.normalizeThemePreference("unknown")).toBeNull();
      expect(tokens.normalizeThemePreference(undefined)).toBeNull();

      expect(tokens.resolveTheme("light", true)).toBe("light");
      expect(tokens.resolveTheme("dark", false)).toBe("dark");
      expect(tokens.resolveTheme("system", true)).toBe("dark");
      expect(tokens.resolveTheme("system", false)).toBe("light");

      window.localStorage.clear();
      tokens.persistTheme("dark", "dark");
      expect(tokens.readStoredTheme()).toBe("dark");
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.style.colorScheme).toBe("dark");
      expect(document.cookie).toContain(`${tokens.THEME_COOKIE_KEY}=dark`);

      tokens.persistTheme("light", "light");
      expect(tokens.readStoredTheme()).toBe("light");
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(tokens.THEME_INIT_SCRIPT).toContain(tokens.THEME_STORAGE_KEY);

      const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("storage blocked");
      });
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("storage blocked");
      });
      expect(tokens.readStoredTheme()).toBeNull();
      expect(() => tokens.persistTheme("dark", "dark")).not.toThrow();
      getItemSpy.mockRestore();
      setItemSpy.mockRestore();

      vi.stubGlobal("window", undefined);
      expect(tokens.readStoredTheme()).toBeNull();
      expect(() => tokens.persistTheme("system", "light")).not.toThrow();
    });
  });
});
