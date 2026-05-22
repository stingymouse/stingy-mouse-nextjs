import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  getFirebaseAuthMock,
  startGlobalLoadingMock,
  stopGlobalLoadingMock,
} = vi.hoisted(() => ({
  getFirebaseAuthMock: vi.fn(),
  startGlobalLoadingMock: vi.fn(),
  stopGlobalLoadingMock: vi.fn(),
}));

vi.mock("@/lib/firebase-client", () => ({
  getFirebaseAuth: () => getFirebaseAuthMock(),
}));

vi.mock("@/lib/global-loading-events", () => ({
  startGlobalLoading: () => startGlobalLoadingMock(),
  stopGlobalLoading: () => stopGlobalLoadingMock(),
}));

describe("auth-backend-client", () => {
  const originalBackendOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    getFirebaseAuthMock.mockReset();
    startGlobalLoadingMock.mockReset();
    stopGlobalLoadingMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalBackendOrigin;
    vi.unstubAllGlobals();
  });

  it("unwraps backend payloads whether data is nested or direct", async () => {
    const client = await import("./auth-backend-client");

    expect(client.unwrapBackendData({ data: { ok: true } })).toEqual({ ok: true });
    expect(client.unwrapBackendData({ ok: true })).toEqual({ ok: true });
    expect(client.unwrapBackendData(null)).toBeNull();
  });

  it("returns null when no backend origin is configured", async () => {
    delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    const client = await import("./auth-backend-client");

    await expect(client.fetchBackendWithAuth("/user")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends backend requests with auth headers and toggles global loading", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080/";
    getFirebaseAuthMock.mockReturnValue({
      currentUser: {
        getIdToken: vi.fn().mockResolvedValue("token-123"),
      },
    });
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ data: { ok: true } }),
    });

    const client = await import("./auth-backend-client");

    await expect(
      client.fetchBackendWithAuth<{ data: { ok: boolean } }>("/user-message/threads", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    ).resolves.toEqual({ data: { ok: true } });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/user-message/threads",
      expect.objectContaining({
        method: "POST",
        headers: expect.any(Headers),
      }),
    );
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer token-123");
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);
    expect(stopGlobalLoadingMock).toHaveBeenCalledTimes(1);
  });

  it("surfaces backend payload messages on HTTP errors", async () => {
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080";
    getFirebaseAuthMock.mockReturnValue(null);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      headers: new Headers({ "content-type": "application/json" }),
      text: vi.fn().mockResolvedValue(
        JSON.stringify({
          data: {
            error: "TARGET NEWS DOES NOT BELONG TO THIS USER",
          },
        }),
      ),
    });

    const client = await import("./auth-backend-client");

    await expect(client.fetchBackendWithAuth("/admin/unpublish-news/1")).rejects.toMatchObject({
      name: "BackendHttpError",
      status: 403,
      message: "TARGET NEWS DOES NOT BELONG TO THIS USER",
    });

    expect(stopGlobalLoadingMock).toHaveBeenCalledTimes(1);
  });

  it("derives fallback messages from backend errors and generic errors", async () => {
    const client = await import("./auth-backend-client");

    const backendError = new client.BackendHttpError({
      status: 400,
      statusText: "Bad Request",
      path: "/user-message/post",
      payload: {
        message: "MESSAGE CONTENT REQUIRED",
      },
    });

    expect(client.getBackendErrorMessage(backendError, "fallback")).toBe(
      "MESSAGE CONTENT REQUIRED",
    );
    expect(client.getBackendErrorMessage(new Error("boom"), "fallback")).toBe("boom");
    expect(client.getBackendErrorMessage({}, "fallback")).toBe("fallback");
  });
});
