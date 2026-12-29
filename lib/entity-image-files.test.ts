import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
} = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (...args: unknown[]) => unwrapBackendDataMock(...args),
}));

function createOriginFile(type: string, uid: string) {
  const file = new File(["image"], `${uid}.${type.split("/").pop() ?? "png"}`, {
    type,
    lastModified: new Date("2026-05-21T00:00:00.000Z").getTime(),
  });

  return Object.assign(file, {
    uid,
    lastModifiedDate: new Date(file.lastModified),
  });
}

describe("entity-image-files", () => {
  const fetchMock = vi.fn();
  const createObjectUrlMock = vi.fn();
  const originalCreateObjectUrl = URL.createObjectURL;

  async function loadModule() {
    vi.resetModules();
    return import("./entity-image-files");
  }

  beforeEach(() => {
    fetchMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockReset();
    createObjectUrlMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectUrlMock,
    });
  });

  afterEach(() => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: originalCreateObjectUrl,
    });
    vi.unstubAllGlobals();
  });

  it("builds upload files and public urls from remote sources", async () => {
    const imageFiles = await loadModule();

    expect(imageFiles.toRemoteUploadFile("https://cdn.example.com/assets/logo.png", 2)).toMatchObject({
      uid: "remote-2-logo.png",
      name: "logo.png",
      status: "done",
      url: "https://cdn.example.com/assets/logo.png",
    });
    expect(imageFiles.toExternalUrlUploadFile(" https://example.com/photo.jpg ")).toMatchObject({
      name: "photo.jpg",
      url: "https://example.com/photo.jpg",
    });
    expect(
      imageFiles.buildPublicUploadUrl(
        "https://bucket.example.com/object.png?X-Amz-Signature=secret",
      ),
    ).toBe("https://bucket.example.com/object.png");
    expect(imageFiles.isHttpUrl("https://example.com")).toBe(true);
    expect(imageFiles.isHttpUrl("ftp://example.com")).toBe(false);
  });

  it("deduplicates upload files and builds preview urls from multiple source types", async () => {
    createObjectUrlMock.mockReturnValue("blob:preview");
    const imageFiles = await loadModule();
    const localFile = createOriginFile("image/png", "local-file-1");

    const normalized = imageFiles.normalizeUploadFiles(
      [
        { uid: "a", name: "one", url: "https://example.com/1.png" },
        { uid: "b", name: "duplicate", url: "https://example.com/1.png" },
        { uid: "c", name: "thumb", thumbUrl: "data:image/png;base64,abc" },
        { uid: "d", name: "local", originFileObj: localFile },
      ],
      2,
    );

    expect(normalized).toEqual([
      { uid: "c", name: "thumb", thumbUrl: "data:image/png;base64,abc" },
      { uid: "d", name: "local", originFileObj: localFile },
    ]);
    expect(
      imageFiles.buildPreviewImageUrls([
        { uid: "remote-1", name: "one", url: "https://example.com/1.png" },
        { uid: "thumb-1", name: "two", thumbUrl: "data:image/png;base64,abc" },
        { uid: "local-1", name: "three", originFileObj: localFile },
      ]),
    ).toEqual([
      { key: "remote-1", url: "https://example.com/1.png" },
      { key: "thumb-1", url: "data:image/png;base64,abc" },
      { key: "local-1", url: "blob:preview", temporary: true },
    ]);
  });

  it("uploads local images and merges them with existing remote urls", async () => {
    const imageFiles = await loadModule();
    const localOne = createOriginFile("image/png", "local-one");
    const localTwo = createOriginFile("image/jpeg", "local-two");

    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        "https://bucket.example.com/upload-one.png?signature=1",
        "https://bucket.example.com/upload-two.jpg?signature=2",
      ],
    });
    unwrapBackendDataMock.mockImplementation((value: unknown) => (value as { data: string[] }).data);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
    });

    await expect(
      imageFiles.uploadManagedImages({
        endpoint: "/site/upload-url",
        files: [
          { uid: "remote", name: "existing", url: "https://cdn.example.com/existing.png" },
          { uid: "one", name: "one.png", type: "image/png", originFileObj: localOne },
          { uid: "two", name: "two.jpg", originFileObj: localTwo },
        ],
        uploadUrlError: "UPLOAD URL ERROR",
      }),
    ).resolves.toEqual([
      "https://cdn.example.com/existing.png",
      "https://bucket.example.com/upload-one.png",
      "https://bucket.example.com/upload-two.jpg",
    ]);

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/site/upload-url",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          images: [
            { filetype: "image/png", extension: "png" },
            { filetype: "image/jpeg", extension: "jpg" },
          ],
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://bucket.example.com/upload-one.png?signature=1",
      expect.objectContaining({
        method: "PUT",
        body: localOne,
        headers: { "Content-Type": "image/png" },
      }),
    );
  });

  it("fails when signed url counts do not match local file counts", async () => {
    const imageFiles = await loadModule();

    fetchBackendWithAuthMock.mockResolvedValue({ data: ["https://bucket.example.com/only-one"] });
    unwrapBackendDataMock.mockImplementation((value: unknown) => (value as { data: string[] }).data);

    await expect(
      imageFiles.uploadManagedImages({
        endpoint: "/news/upload-url",
        files: [
          { uid: "one", name: "one.png", originFileObj: createOriginFile("image/png", "local-1") },
          { uid: "two", name: "two.png", originFileObj: createOriginFile("image/png", "local-2") },
        ],
        uploadUrlError: "UPLOAD URL ERROR",
      }),
    ).rejects.toThrow("UPLOAD URL ERROR");
  });

  it("falls back to image/jpeg when originFileObj.type is empty so presign and S3 PUT match", async () => {
    const imageFiles = await loadModule();
    const emptyTypeFile = createOriginFile("", "local-empty");

    fetchBackendWithAuthMock.mockResolvedValue({
      data: ["https://bucket.example.com/upload-empty.jpg?signature=3"],
    });
    unwrapBackendDataMock.mockImplementation((value: unknown) => (value as { data: string[] }).data);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
    });

    await expect(
      imageFiles.uploadManagedImages({
        endpoint: "/item/upload-url",
        files: [{ uid: "empty", name: "photo.jpg", type: "", originFileObj: emptyTypeFile }],
        uploadUrlError: "UPLOAD URL ERROR",
      }),
    ).resolves.toEqual(["https://bucket.example.com/upload-empty.jpg"]);

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/item/upload-url",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          images: [{ filetype: "image/jpeg", extension: "jpg" }],
        }),
      }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://bucket.example.com/upload-empty.jpg?signature=3",
      expect.objectContaining({
        method: "PUT",
        body: emptyTypeFile,
        headers: { "Content-Type": "image/jpeg" },
      }),
    );
  });

  it("prefers backend publicUrls and remaps private R2 presign endpoints when NEXT_PUBLIC_MEDIA_BASE_URL is set", async () => {
    const imageFiles = await loadModule();
    const localFile = createOriginFile("image/webp", "local-r2");

    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        "https://acc123.r2.cloudflarestorage.com/mouse-media/news-images/r2.webp?X-Amz-Signature=sig",
      ],
      publicUrls: ["https://media.stingymouse.com/news-images/r2.webp"],
    });
    unwrapBackendDataMock.mockImplementation((value: unknown) => (value as { data: string[] }).data);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
    });

    await expect(
      imageFiles.uploadManagedImages({
        endpoint: "/news/image-upload-url",
        files: [{ uid: "r2", name: "deal.webp", type: "image/webp", originFileObj: localFile }],
        uploadUrlError: "UPLOAD URL ERROR",
      }),
    ).resolves.toEqual(["https://media.stingymouse.com/news-images/r2.webp"]);

    expect(
      imageFiles.buildPublicUploadUrl(
        "https://acc123.r2.cloudflarestorage.com/mouse-media/brand-images/logo.png?X-Amz-Signature=sig",
        "https://media.stingymouse.com/",
      ),
    ).toBe("https://media.stingymouse.com/brand-images/logo.png");
  });
});
