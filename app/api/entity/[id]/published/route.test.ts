import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("PATCH /api/entity/[id]/published", () => {
  const originalPublicOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
  const originalServerOrigin = process.env.BACKEND_ORIGIN;
  const fetchMock = vi.fn();

  async function loadRoute() {
    vi.resetModules();
    return import("./route");
  }

  function buildRequest(
    body: string | null,
    headers?: Record<string, string>,
  ) {
    return new NextRequest("http://localhost:3000/api/entity/test-id/published", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        ...headers,
      },
      body: body ?? undefined,
    });
  }

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080/";
    delete process.env.BACKEND_ORIGIN;
  });

  afterEach(() => {
    if (originalPublicOrigin === undefined) {
      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    } else {
      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalPublicOrigin;
    }

    if (originalServerOrigin === undefined) {
      delete process.env.BACKEND_ORIGIN;
    } else {
      process.env.BACKEND_ORIGIN = originalServerOrigin;
    }

    vi.unstubAllGlobals();
  });

  it("returns 500 when backend origin is not configured", async () => {
    delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    delete process.env.BACKEND_ORIGIN;
    const { PATCH } = await loadRoute();

    const response = await PATCH(
      buildRequest(JSON.stringify({ kind: "news", published: true })),
      { params: Promise.resolve({ id: "news-1" }) },
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Backend origin is not configured.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 400 for blank id, invalid JSON, unsupported kind, or non-boolean published flag", async () => {
    const { PATCH } = await loadRoute();

    const blankIdRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "news", published: true })),
      { params: Promise.resolve({ id: "   " }) },
    );
    expect(blankIdRes.status).toBe(400);
    await expect(blankIdRes.json()).resolves.toEqual({
      error: "Entity id is required.",
    });

    const invalidJsonRes = await PATCH(buildRequest("{bad-json"), {
      params: Promise.resolve({ id: "news-1" }),
    });
    expect(invalidJsonRes.status).toBe(400);
    await expect(invalidJsonRes.json()).resolves.toEqual({
      error: "A valid entity kind is required.",
    });

    const invalidKindRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "user", published: true })),
      { params: Promise.resolve({ id: "news-1" }) },
    );
    expect(invalidKindRes.status).toBe(400);
    await expect(invalidKindRes.json()).resolves.toEqual({
      error: "A valid entity kind is required.",
    });

    const invalidPublishedRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "news", published: "yes" })),
      { params: Promise.resolve({ id: "news-1" }) },
    );
    expect(invalidPublishedRes.status).toBe(400);
    await expect(invalidPublishedRes.json()).resolves.toEqual({
      error: "A boolean published value is required.",
    });

    const traversalRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "news", published: true })),
      { params: Promise.resolve({ id: ".." }) },
    );
    expect(traversalRes.status).toBe(400);
    expect(traversalRes.headers.get("cache-control")).toBe("no-store");
    await expect(traversalRes.json()).resolves.toEqual({
      error: "Invalid entity id.",
    });

    const slashIdRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "news", published: true })),
      { params: Promise.resolve({ id: "news/id 1" }) },
    );
    expect(slashIdRes.status).toBe(400);
    await expect(slashIdRes.json()).resolves.toEqual({
      error: "Invalid entity id.",
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards valid PATCH requests across all supported entity kinds with Authorization header", async () => {
    const { PATCH } = await loadRoute();
    const kinds = ["news", "item", "site", "brand", "event"] as const;

    for (const kind of kinds) {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json; charset=utf-8" }),
        text: vi.fn().mockResolvedValue(JSON.stringify({ data: { kind, published: false } })),
      });

      const response = await PATCH(
        buildRequest(JSON.stringify({ kind, published: false }), {
          authorization: "Bearer jwt-token",
        }),
        { params: Promise.resolve({ id: `${kind}_id-1` }) },
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(response.headers.get("cache-control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({
        data: { kind, published: false },
      });

      const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
      expect(url).toBe(`http://localhost:8080/${kind}/published/${kind}_id-1`);
      expect(init.method).toBe("PUT");
      expect(init.body).toBe(JSON.stringify({ published: false }));
      const forwardedHeaders = init.headers as Headers;
      expect(forwardedHeaders.get("Content-Type")).toBe("application/json");
      expect(forwardedHeaders.get("Authorization")).toBe("Bearer jwt-token");
    }
  });

  it("supports BACKEND_ORIGIN fallback, omitted auth header, 204/empty bodies, and safe JSON errors", async () => {
    delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    process.env.BACKEND_ORIGIN = "http://backend.internal:9000/";
    const { PATCH } = await loadRoute();

    // Empty 200 body without content-type header
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(""),
    });

    const emptyOkRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "item", published: true })),
      { params: Promise.resolve({ id: "item-42" }) },
    );

    expect(emptyOkRes.status).toBe(200);
    expect(emptyOkRes.headers.get("content-type")).toContain("application/json");
    expect(emptyOkRes.headers.get("cache-control")).toBe("no-store");
    await expect(emptyOkRes.json()).resolves.toEqual({ success: true });

    const [firstUrl, firstInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(firstUrl).toBe("http://backend.internal:9000/item/published/item-42");
    expect((firstInit.headers as Headers).get("Authorization")).toBeNull();

    // 204 No Content response
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(""),
    });

    const noContentRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "item", published: false })),
      { params: Promise.resolve({ id: "item-42" }) },
    );
    expect(noContentRes.status).toBe(204);
    expect(noContentRes.headers.get("cache-control")).toBe("no-store");

    // Empty 403 error body -> { success: false }
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(""),
    });

    const emptyErrRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "brand", published: false })),
      { params: Promise.resolve({ id: "brand-7" }) },
    );

    expect(emptyErrRes.status).toBe(403);
    await expect(emptyErrRes.json()).resolves.toEqual({ success: false });

    // Non-JSON backend 500 error wrapped safely as JSON (never reflecting upstream HTML/text)
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      headers: new Headers({ "content-type": "text/html" }),
      text: vi.fn().mockResolvedValue("<html>Database error</html>"),
    });

    const textErrRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "site", published: true })),
      { params: Promise.resolve({ id: "site-9" }) },
    );

    expect(textErrRes.status).toBe(500);
    expect(textErrRes.headers.get("content-type")).toContain("application/json");
    await expect(textErrRes.json()).resolves.toEqual({
      error: "Upstream returned a non-JSON error response.",
    });

    // Upstream network error returns clean 502 JSON
    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

    const networkErrRes = await PATCH(
      buildRequest(JSON.stringify({ kind: "site", published: true })),
      { params: Promise.resolve({ id: "site-9" }) },
    );

    expect(networkErrRes.status).toBe(502);
    expect(networkErrRes.headers.get("cache-control")).toBe("no-store");
    await expect(networkErrRes.json()).resolves.toEqual({
      error: "Failed to reach backend service.",
    });
  });
});
