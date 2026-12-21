import { renderHook, act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { messageErrorMock } = vi.hoisted(() => ({
  messageErrorMock: vi.fn(),
}));

vi.mock("antd", () => ({
  App: {
    useApp: () => ({ message: { error: messageErrorMock } }),
  },
}));

import { BackendHttpError } from "@/lib/auth-backend-client";
import {
  createEndAfterStartValidator,
  isFormFieldsValid,
  isFormValidationError,
  useEntityFormSubmit,
  validateOptionalHttpUrl,
} from "@/lib/entity-form-submit";

describe("entity form submit helpers", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    messageErrorMock.mockReset();
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("detects antd validation errors and validates form fields", async () => {
    expect(isFormValidationError({ errorFields: [] })).toBe(true);
    expect(isFormValidationError(new Error("boom"))).toBe(false);

    await expect(
      isFormFieldsValid({ validateFields: async () => undefined }),
    ).resolves.toBe(true);
    const scrollToField = vi.fn();
    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw { errorFields: [{ name: ["title"] }] };
        },
        scrollToField,
      }),
    ).resolves.toBe(false);
    expect(scrollToField).toHaveBeenCalledWith(["title"], {
      behavior: "smooth",
      block: "center",
    });

    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw { errorFields: [{ name: ["title"] }] };
        },
        scrollToField: () => {
          throw new Error("no scroll");
        },
      }),
    ).resolves.toBe(false);

    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw new Error("plain error");
        },
        scrollToField,
      }),
    ).resolves.toBe(false);
    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw { errorFields: [] };
        },
        scrollToField,
      }),
    ).resolves.toBe(false);
    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw { errorFields: [{}] };
        },
        scrollToField,
      }),
    ).resolves.toBe(false);
    await expect(
      isFormFieldsValid({
        validateFields: async () => {
          throw { errorFields: [{ name: null }] };
        },
        scrollToField,
      }),
    ).resolves.toBe(false);
  });

  it("validates optional HTTP URLs and end-after-start timestamps", async () => {
    await expect(validateOptionalHttpUrl({}, undefined)).resolves.toBeUndefined();
    await expect(validateOptionalHttpUrl({}, "   ")).resolves.toBeUndefined();
    await expect(validateOptionalHttpUrl({}, "https://example.com")).resolves.toBeUndefined();
    await expect(validateOptionalHttpUrl({}, "not-a-url")).rejects.toThrow(
      "Enter a valid http or https URL.",
    );

    const validator = createEndAfterStartValidator(() => "2026-05-10T10:00");
    await expect(validator({}, undefined)).resolves.toBeUndefined();
    await expect(validator({}, "2026-05-11T10:00")).resolves.toBeUndefined();
    await expect(validator({}, "2026-05-09T10:00")).rejects.toThrow(
      "End time must be after start time.",
    );

    const noStartValidator = createEndAfterStartValidator(() => null);
    await expect(noStartValidator({}, "2026-05-09T10:00")).resolves.toBeUndefined();
  });

  it("runs the action once and ignores concurrent submissions", async () => {
    const { result } = renderHook(() => useEntityFormSubmit("fallback"));
    let calls = 0;
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const first = act(async () => {
      await result.current.runSubmit(async () => {
        calls += 1;
        await gate;
      });
    });
    await act(async () => {
      await result.current.runSubmit(async () => {
        calls += 1;
      });
    });
    release?.();
    await first;

    expect(calls).toBe(1);
    expect(result.current.submitting).toBe(false);
    expect(messageErrorMock).not.toHaveBeenCalled();
  });

  it("surfaces backend messages for 4xx without console noise", async () => {
    const { result } = renderHook(() => useEntityFormSubmit("fallback"));

    await act(async () => {
      await result.current.runSubmit(async () => {
        throw new BackendHttpError({
          status: 409,
          statusText: "Conflict",
          path: "/brand",
          payload: { message: "Brand already exists" },
        });
      });
    });

    expect(messageErrorMock).toHaveBeenCalledWith("Brand already exists");
    expect(result.current.submitError).toBe("Brand already exists");
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.clearSubmitError();
    });
    expect(result.current.submitError).toBeNull();
  });

  it("reports unknown errors with the fallback and logs them", async () => {
    const { result } = renderHook(() => useEntityFormSubmit("save failed"));

    await act(async () => {
      await result.current.runSubmit(async () => {
        throw { detail: "no Error instance here" };
      });
    });

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("save failed");
    });
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(result.current.submitting).toBe(false);
  });

  it("stays silent for antd validation errors", async () => {
    const { result } = renderHook(() => useEntityFormSubmit("save failed"));

    await act(async () => {
      await result.current.runSubmit(async () => {
        throw { errorFields: [{ name: ["name"] }] };
      });
    });

    expect(messageErrorMock).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });
});