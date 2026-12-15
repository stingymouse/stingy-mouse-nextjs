import { describe, expect, it } from "vitest";

import { commonEn } from "@/i18n/en/common";
import {
  resolveAuthErrorCode,
  resolveAuthErrorMessage,
} from "@/lib/auth-error-messages";

const messages = commonEn.auth.login;

describe("resolveAuthErrorCode", () => {
  it("reads auth/* codes from firebase-style errors", () => {
    expect(
      resolveAuthErrorCode(Object.assign(new Error("boom"), { code: "auth/too-many-requests" })),
    ).toBe("auth/too-many-requests");
  });

  it("ignores non-auth codes and non-error values", () => {
    expect(resolveAuthErrorCode(Object.assign(new Error("boom"), { code: "storage/bucket-x" }))).toBeNull();
    expect(resolveAuthErrorCode(new Error("plain"))).toBeNull();
    expect(resolveAuthErrorCode({ errorFields: [] })).toBeNull();
    expect(resolveAuthErrorCode(null)).toBeNull();
  });
});

describe("resolveAuthErrorMessage", () => {
  it("maps known firebase codes to localized messages", () => {
    expect(
      resolveAuthErrorMessage(
        Object.assign(new Error("Firebase: Error (auth/invalid-credential)."), {
          code: "auth/invalid-credential",
        }),
        messages,
      ),
    ).toBe(messages.errorInvalidCredential);

    expect(
      resolveAuthErrorMessage(
        Object.assign(new Error("popup"), { code: "auth/popup-closed-by-user" }),
        messages,
      ),
    ).toBe(messages.errorPopupClosed);
  });

  it("falls back to the raw error message for unknown errors", () => {
    expect(
      resolveAuthErrorMessage(
        Object.assign(new Error("Firebase: Error (auth/internal-error)."), {
          code: "auth/internal-error",
        }),
        messages,
      ),
    ).toBe("Firebase: Error (auth/internal-error).");

    expect(resolveAuthErrorMessage(new Error("Custom failure"), messages)).toBe("Custom failure");
  });

  it("uses the generic fallback for unmapped firebase codes without a message", () => {
    expect(
      resolveAuthErrorMessage(
        Object.assign(new Error("   "), { code: "auth/unmapped-code" }),
        messages,
      ),
    ).toBe(messages.errorFallback);
  });

  it("returns null for non-Error rejections such as antd validation failures", () => {
    expect(resolveAuthErrorMessage({ errorFields: [{ name: ["email"] }] }, messages)).toBeNull();
    expect(resolveAuthErrorMessage(undefined, messages)).toBeNull();
  });
});