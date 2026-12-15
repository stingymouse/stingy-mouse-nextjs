import {
  getBackendErrorMessage,
  isBackendHttpError,
} from "@/lib/auth-backend-client";

type MessageLike = {
  error: (content: string) => void;
};

/**
 * Reports a submit failure consistently across entity save forms:
 * antd validation errors stay silent (fields render inline), 4xx backend
 * errors surface the backend message without console noise, and anything
 * else is logged and reported with the caller's fallback message.
 */
export function reportSubmitError(
  error: unknown,
  message: MessageLike,
  fallbackMessage: string,
): void {
  if (error && typeof error === "object" && "errorFields" in error) {
    return;
  }

  if (isBackendHttpError(error) && error.status < 500) {
    message.error(getBackendErrorMessage(error, fallbackMessage));
    return;
  }

  console.error(error);
  message.error(fallbackMessage);
}