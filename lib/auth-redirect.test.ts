import { describe, expect, it } from "vitest";

import { buildLoginHref, sanitizeRedirectPath } from "./auth-redirect";

describe("auth-redirect", () => {
  it("sanitizes unsafe and auth-loop redirect targets back to fallback", () => {
    expect(sanitizeRedirectPath(undefined)).toBe("/home");
    expect(sanitizeRedirectPath("https://evil.example.com")).toBe("/home");
    expect(sanitizeRedirectPath("//evil.example.com")).toBe("/home");
    expect(sanitizeRedirectPath("/\\evil")).toBe("/home");
    expect(sanitizeRedirectPath("/news\\evil")).toBe("/home");
    expect(sanitizeRedirectPath("/\u0000evil")).toBe("/home");
    expect(sanitizeRedirectPath("/news\r\nSet-Cookie: a=b")).toBe("/home");
    expect(sanitizeRedirectPath("/login")).toBe("/home");
    expect(sanitizeRedirectPath("/login?redirect=/news-list")).toBe("/home");
    expect(sanitizeRedirectPath("/login#section")).toBe("/home");
    expect(sanitizeRedirectPath("/logout")).toBe("/home");
    expect(sanitizeRedirectPath("/verify")).toBe("/home");
  });

  it("preserves safe relative app paths", () => {
    expect(sanitizeRedirectPath("/news-detail/abc-123")).toBe("/news-detail/abc-123");
    expect(sanitizeRedirectPath("/item-list/page/2?brandId=b1")).toBe(
      "/item-list/page/2?brandId=b1",
    );
  });

  it("builds clean login links with redirect query only when helpful", () => {
    expect(buildLoginHref(null)).toBe("/login");
    expect(buildLoginHref("/")).toBe("/login");
    expect(buildLoginHref("/home")).toBe("/login");
    expect(buildLoginHref("/login")).toBe("/login");
    expect(buildLoginHref("/news-detail/42")).toBe(
      "/login?redirect=%2Fnews-detail%2F42",
    );
  });
});
