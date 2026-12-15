const FIREBASE_ERROR_MESSAGE_KEYS: Record<string, string> = {
  "auth/invalid-credential": "errorInvalidCredential",
  "auth/user-not-found": "errorUserNotFound",
  "auth/wrong-password": "errorWrongPassword",
  "auth/invalid-email": "errorInvalidEmail",
  "auth/email-already-in-use": "errorEmailAlreadyInUse",
  "auth/weak-password": "errorWeakPassword",
  "auth/user-disabled": "errorUserDisabled",
  "auth/too-many-requests": "errorTooManyRequests",
  "auth/network-request-failed": "errorNetwork",
  "auth/popup-closed-by-user": "errorPopupClosed",
  "auth/popup-blocked": "errorPopupBlocked",
  "auth/cancelled-popup-request": "errorPopupCancelled",
  "auth/requires-recent-login": "errorFallback",
};

export type AuthErrorMessages = {
  errorFallback: string;
} & Record<string, string>;

export function resolveAuthErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string" && code.startsWith("auth/")) {
      return code;
    }
  }

  return null;
}

export function resolveAuthErrorMessage(
  error: unknown,
  messages: AuthErrorMessages,
): string | null {
  const code = resolveAuthErrorCode(error);

  if (code) {
    const messageKey = FIREBASE_ERROR_MESSAGE_KEYS[code];
    const mappedMessage = messageKey ? messages[messageKey] : undefined;
    if (mappedMessage) {
      return mappedMessage;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return code ? messages.errorFallback : null;
}