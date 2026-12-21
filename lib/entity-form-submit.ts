import * as React from "react";
import { App as AntdApp } from "antd";

import {
  getBackendErrorMessage,
  isBackendHttpError,
} from "@/lib/auth-backend-client";
import { isHttpUrl } from "@/lib/entity-image-files";

export function validateOptionalHttpUrl(
  _: unknown,
  value: string | undefined,
): Promise<void> {
  if (!value || !value.trim() || isHttpUrl(value)) {
    return Promise.resolve();
  }

  return Promise.reject(new Error("Enter a valid http or https URL."));
}

export function createEndAfterStartValidator(
  getStartValue: () => unknown,
  message = "End time must be after start time.",
) {
  return (_: unknown, value: string | undefined): Promise<void> => {
    if (!value) {
      return Promise.resolve();
    }

    const currentStart = getStartValue();
    if (
      typeof currentStart === "string" &&
      currentStart &&
      new Date(value) < new Date(currentStart)
    ) {
      return Promise.reject(new Error(message));
    }

    return Promise.resolve();
  };
}

export function isFormValidationError(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "errorFields" in error);
}

function extractFirstErrorFieldName(error: unknown): unknown {
  if (!isFormValidationError(error)) {
    return null;
  }

  const fields = (error as { errorFields?: unknown }).errorFields;
  if (!Array.isArray(fields) || fields.length === 0) {
    return null;
  }

  const first = fields[0];
  if (first && typeof first === "object" && "name" in first) {
    return (first as { name?: unknown }).name ?? null;
  }

  return null;
}

export async function isFormFieldsValid(form: {
  validateFields: () => Promise<unknown>;
  scrollToField?: (name: never, options?: Record<string, unknown>) => void;
}): Promise<boolean> {
  try {
    await form.validateFields();
    return true;
  } catch (error) {
    const firstField = extractFirstErrorFieldName(error);
    if (firstField && typeof form.scrollToField === "function") {
      try {
        form.scrollToField(firstField as never, {
          behavior: "smooth",
          block: "center",
        });
      } catch {
        // ignore scroll errors in non-browser environments
      }
    }
    return false;
  }
}

export function useEntityFormSubmit(fallbackMessage: string) {
  const { message } = AntdApp.useApp();
  const inFlightRef = React.useRef(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const clearSubmitError = React.useCallback(() => {
    setSubmitError(null);
  }, []);

  const runSubmit = React.useCallback(
    async (action: () => Promise<void>) => {
      if (inFlightRef.current) {
        return;
      }
      inFlightRef.current = true;
      setSubmitting(true);
      setSubmitError(null);

      try {
        await action();
      } catch (error) {
        if (!isFormValidationError(error)) {
          const isClientHttpError = isBackendHttpError(error) && error.status < 500;
          if (!isClientHttpError) {
            console.error(error);
          }
          const resolvedMessage = isClientHttpError
            ? getBackendErrorMessage(error, fallbackMessage)
            : fallbackMessage;
          setSubmitError(resolvedMessage);
          message.error(resolvedMessage);
        }
      } finally {
        inFlightRef.current = false;
        setSubmitting(false);
      }
    },
    [fallbackMessage, message],
  );

  return { submitting, submitError, clearSubmitError, runSubmit };
}
