import * as React from "react";
import { App as AntdApp } from "antd";

import {
  getBackendErrorMessage,
  isBackendHttpError,
} from "@/lib/auth-backend-client";

export function isFormValidationError(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "errorFields" in error);
}

export async function isFormFieldsValid(form: {
  validateFields: () => Promise<unknown>;
}): Promise<boolean> {
  try {
    await form.validateFields();
    return true;
  } catch {
    // antd renders per-field validation errors inline; nothing else to do.
    return false;
  }
}

export function useEntityFormSubmit(fallbackMessage: string) {
  const { message } = AntdApp.useApp();
  const inFlightRef = React.useRef(false);
  const [submitting, setSubmitting] = React.useState(false);

  const runSubmit = React.useCallback(
    async (action: () => Promise<void>) => {
      if (inFlightRef.current) {
        return;
      }
      inFlightRef.current = true;
      setSubmitting(true);

      try {
        await action();
      } catch (error) {
        if (!isFormValidationError(error)) {
          if (!isBackendHttpError(error) || error.status >= 500) {
            console.error(error);
          }
          message.error(getBackendErrorMessage(error, fallbackMessage));
        }
      } finally {
        inFlightRef.current = false;
        setSubmitting(false);
      }
    },
    [fallbackMessage, message],
  );

  return { submitting, runSubmit };
}