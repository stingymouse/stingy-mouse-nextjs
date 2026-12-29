"use client";

import Link from "next/link";
import { App } from "antd";
import React from "react";

import {
  MessageConversationPanel,
  sortMessagesChronologically,
  type ConversationMessageRecord,
} from "@/components/page/shared/message-conversation-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  dismissNotificationsByEntity,
  refreshNotifications,
} from "@/lib/notifications";

type UserDirectMessagePanelProps = {
  userId: string;
  userName: string;
};

function formatTimestamp(value: string | undefined, locale: SupportedLocale) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function UserDirectMessagePanel({
  userId,
  userName,
}: UserDirectMessagePanelProps) {
  const auth = useAuth();
  const { message } = App.useApp();
  const { locale } = useLocale();
  const copy = getAppMessages(locale).userProfile.directMessage;
  const [directMessages, setDirectMessages] = React.useState<
    ConversationMessageRecord[]
  >([]);
  const [text, setText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [draftRestored, setDraftRestored] = React.useState(false);
  const selfId =
    auth.profile &&
    typeof auth.profile === "object" &&
    "pkey" in auth.profile &&
    typeof auth.profile.pkey === "string"
      ? auth.profile.pkey
      : null;
  const draftKey = selfId ? `StingyMouse-dm-draft-${selfId}-${userId}` : null;
  const hydratedDraftKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!draftKey) {
      hydratedDraftKeyRef.current = null;
      const timeoutId = window.setTimeout(() => {
        setText("");
        setDraftRestored(false);
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    if (hydratedDraftKeyRef.current !== draftKey) {
      hydratedDraftKeyRef.current = draftKey;
      const timeoutId = window.setTimeout(() => {
        try {
          const saved = window.localStorage.getItem(draftKey);
          if (saved) {
            setText(saved);
            setDraftRestored(true);
          } else {
            setText("");
            setDraftRestored(false);
          }
        } catch {
          setText("");
          setDraftRestored(false);
        }
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    try {
      if (text.trim()) {
        window.localStorage.setItem(draftKey, text);
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      // Storage unavailable; drafts simply do not persist.
    }
  }, [text, draftKey]);

  const loadSequenceRef = React.useRef(0);

  const loadMessages = React.useCallback(async () => {
    const requestId = ++loadSequenceRef.current;

    if (!auth.profile) {
      setDirectMessages([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetchBackendWithAuth<{
        data?: ConversationMessageRecord[];
      }>("/user-message/detail", {
        method: "POST",
        body: JSON.stringify({
          id: userId,
          offset: 0,
          num: 50,
          orderField: "timestamp",
          orderBy: "desc",
          getTotalCount: true,
        }),
      });

      if (requestId !== loadSequenceRef.current) {
        return;
      }

      setDirectMessages(
        sortMessagesChronologically(unwrapBackendData(response) ?? []),
      );

      // Opening the conversation marks the partner's unread messages read.
      // Fire-and-forget: a failure here must not break reading.
      void fetchBackendWithAuth("/user-message/read", {
        method: "POST",
        body: JSON.stringify({ id: userId }),
      }).catch(() => {
        // Read-state persistence is best-effort on open.
      });
    } catch (error) {
      if (requestId !== loadSequenceRef.current) {
        return;
      }
      console.error(error);
      message.error(copy.loadError);
    } finally {
      if (requestId === loadSequenceRef.current) {
        setLoading(false);
      }
    }
  }, [auth.profile, copy.loadError, message, userId]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadMessages();
    }, 0);

    return () => {
      loadSequenceRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [loadMessages]);

  const onSend = React.useCallback(async () => {
    if (!text.trim()) {
      return;
    }

    setSending(true);
    try {
      await fetchBackendWithAuth("/user-message/post", {
        method: "POST",
        body: JSON.stringify({
          id: userId,
          content: text,
        }),
      });

      setText("");
      setDraftRestored(false);
      if (selfId && userId === selfId) {
        void refreshNotifications();
      } else {
        dismissNotificationsByEntity("user", userId);
        void refreshNotifications();
      }
      void loadMessages();
      message.success(copy.sendSuccess);
    } catch (error) {
      console.error(error);
      message.error(getBackendErrorMessage(error, copy.sendError));
    } finally {
      setSending(false);
    }
  }, [
    copy.sendError,
    copy.sendSuccess,
    loadMessages,
    message,
    selfId,
    text,
    userId,
  ]);

  return (
    <div className="sm-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--sm-text)]">
            {copy.title}
          </h2>
        </div>
      </div>

      {!auth.profile && !auth.loading ? (
        <div className="mt-6 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-10 text-sm leading-7 text-[var(--sm-text-secondary)]">
          {copy.signInPrefix} {userName}.{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--sm-link)] underline"
          >
            {copy.openLogin}
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <MessageConversationPanel
            messages={directMessages}
            selfId={selfId}
            loading={loading}
            loadingText={copy.loadingMessages}
            emptyContent={
              <p className="m-0 text-sm text-[var(--sm-text-muted)]">
                {copy.empty}
              </p>
            }
            value={text}
            onValueChange={setText}
            onSend={() => void onSend()}
            sending={sending}
            placeholder={copy.placeholder.replace("{name}", userName)}
            sendLabel={copy.send}
            previewLabel={copy.preview}
            draftRestoredText={draftRestored ? copy.draftRestored : null}
            composerRows={5}
            formatTimestamp={(value) => formatTimestamp(value, locale)}
          />
        </div>
      )}
    </div>
  );
}
