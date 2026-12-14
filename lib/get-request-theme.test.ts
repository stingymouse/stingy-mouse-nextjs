import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCookieMock } = vi.hoisted(() => ({
  getCookieMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: getCookieMock,
  })),
}));

import { getRequestTheme } from "./get-request-theme";

describe("getRequestTheme", () => {
  beforeEach(() => {
    getCookieMock.mockReset();
  });

  it("returns dark preference and dark initialResolved when cookie is dark", async () => {
    getCookieMock.mockReturnValue({ value: "dark" });
    await expect(getRequestTheme()).resolves.toEqual({
      preference: "dark",
      initialResolved: "dark",
    });
  });

  it("returns light preference when cookie is light", async () => {
    getCookieMock.mockReturnValue({ value: "light" });
    await expect(getRequestTheme()).resolves.toEqual({
      preference: "light",
      initialResolved: "light",
    });
  });

  it("falls back to system/light when cookie is missing or invalid", async () => {
    getCookieMock.mockReturnValue({ value: "invalid-value" });
    await expect(getRequestTheme()).resolves.toEqual({
      preference: "system",
      initialResolved: "light",
    });

    getCookieMock.mockReturnValue(undefined);
    await expect(getRequestTheme()).resolves.toEqual({
      preference: "system",
      initialResolved: "light",
    });
  });
});
