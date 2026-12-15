import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("getUserDetailOrThrow", () => {
  const originalBackendOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalBackendOrigin;
    vi.unstubAllGlobals();
  });

  function jsonResponse(status: number, body: unknown) {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: vi.fn().mockResolvedValue(body),
    };
  }

  it("unwraps envelope payloads from the user detail endpoint", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://test-backend";
    fetchMock.mockResolvedValue(jsonResponse(200, { data: { pkey: "u-1" } }));
    const api = await import("./stingy-mouse-api");

    await expect(api.getUserDetailOrThrow("u-1")).resolves.toEqual({ pkey: "u-1" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://test-backend/user/detail/u-1",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("returns null for a genuinely missing user without throwing", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://test-backend";
    fetchMock.mockResolvedValue(jsonResponse(200, { data: null }));
    const api = await import("./stingy-mouse-api");

    await expect(api.getUserDetailOrThrow("missing")).resolves.toBeNull();
  });

  it("throws on backend error responses instead of rendering empty state", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://test-backend";
    fetchMock.mockResolvedValue(jsonResponse(503, {}));
    const api = await import("./stingy-mouse-api");

    await expect(api.getUserDetailOrThrow("u-1")).rejects.toThrow(/503/);
  });

  it("propagates network failures instead of swallowing them", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://test-backend";
    fetchMock.mockRejectedValue(new Error("network down"));
    const api = await import("./stingy-mouse-api");

    await expect(api.getUserDetailOrThrow("u-1")).rejects.toThrow("network down");
  });

  it("returns null when no backend origin is configured", async () => {
    delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    const api = await import("./stingy-mouse-api");

    await expect(api.getUserDetailOrThrow("u-1")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});