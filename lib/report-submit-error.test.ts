import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendHttpError } from "@/lib/auth-backend-client";
import { reportSubmitError } from "@/lib/report-submit-error";

describe("reportSubmitError", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  const messageError = vi.fn();
  const message = { error: messageError };

  beforeEach(() => {
    messageError.mockReset();
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("stays silent for antd validation errors", () => {
    reportSubmitError({ errorFields: [] }, message, "fallback");

    expect(messageError).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("surfaces backend messages for 4xx without console noise", () => {
    reportSubmitError(
      new BackendHttpError({
        status: 409,
        statusText: "Conflict",
        path: "/news",
        payload: { message: "Link already used" },
      }),
      message,
      "fallback",
    );

    expect(messageError).toHaveBeenCalledWith("Link already used");
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("logs and falls back for 5xx and unknown errors", () => {
    reportSubmitError(
      new BackendHttpError({
        status: 500,
        statusText: "Server Error",
        path: "/news",
        payload: { message: "internal detail" },
      }),
      message,
      "fallback",
    );
    reportSubmitError("plain failure", message, "fallback");

    expect(messageError).toHaveBeenCalledTimes(2);
    expect(messageError).toHaveBeenNthCalledWith(1, "fallback");
    expect(messageError).toHaveBeenNthCalledWith(2, "fallback");
    expect(consoleErrorSpy).toHaveBeenCalledTimes(2);
  });
});