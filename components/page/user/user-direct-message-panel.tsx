"use client";

import Link from "next/link";
import { App, Button } from "antd";
import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

type UserDirectMessagePanelProps = {
  userId: string;
  userName: string;
};

type MessageRecord = {
  pkey: string;
  content?: string;
  timestamp?: string;
  sender_id?: string;
};

const DM_QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🔥", "🙏"];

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
  const [directMessages, setDirectMessages] = React.useState<MessageRecord[]>([]);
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
        data?: MessageRecord[];
      }>("/user-message/detail", {
        method: "POST",
        body: JSON.stringify({
          id: userId,
          offset: 0,
          num: 30,
          orderField: "timestamp",
          orderBy: "asc",
          getTotalCount: true,
        }),
      });

      if (requestId !== loadSequenceRef.current) {
        return;
      }

      setDirectMessages(unwrapBackendData(response) ?? []);

      // Opening the conversation marks the partner's unread messages read
      // (backend messaging redesign, stingy-mouse-backend #74). Fire-and-
      // forget: a failure here must not break reading, and an older backend
      // simply 404s the route.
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
      void loadMessages();
      message.success(copy.sendSuccess);
    } catch (error) {
      console.error(error);
      message.error(copy.sendError);
    } finally {
      setSending(false);
    }
  }, [copy.sendError, copy.sendSuccess, loadMessages, message, text, userId]);

  return (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{copy.title}</h2>
        </div>
      </div>

      {!auth.profile && !auth.loading ? (
        <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
          {copy.signInPrefix} {userName}.
          {" "}
          <Link href="/login" className="font-medium text-[#007c83] underline">
            {copy.openLogin}
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 max-h-[26rem] space-y-4 overflow-y-auto rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
            {loading ? (
              <p className="text-sm text-slate-500">{copy.loadingMessages}</p>
            ) : directMessages.length > 0 ? (
              directMessages.map((entry) => {
                const selfId =
                  auth.profile &&
                  typeof auth.profile === "object" &&
                  "pkey" in auth.profile &&
                  typeof auth.profile.pkey === "string"
                    ? auth.profile.pkey
                    : null;
                const selfAuthored = entry.sender_id === selfId;

                return (
                  <div
                    key={entry.pkey}
                    className={[
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6",
                      selfAuthored
                        ? "ml-auto bg-[#daf6f4] text-slate-700"
                        : "bg-white text-slate-700 shadow-sm",
                    ].join(" ")}
                  >
                    <MarkdownContent
                      content={entry.content ?? ""}
                      className="text-sm leading-6 text-inherit [&_p]:leading-6 [&_p+p]:mt-2"
                    />
                    {entry.timestamp ? (
                      <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-400">
                        {formatTimestamp(entry.timestamp, locale)}
                      </p>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">
                {copy.empty}
              </p>
            )}
          </div>

          <div className="mt-4">
            {draftRestored && text.trim() ? (
              <p className="mb-2 text-xs text-[var(--sm-text-muted)]">
                {copy.draftRestored}
              </p>
            ) : null}
            <EmojiTextArea
              rows={5}
              value={text}
              onValueChange={setText}
              placeholder={copy.placeholder.replace("{name}", userName)}
              quickPickChars={DM_QUICK_EMOJIS}
            />
            {text.trim() ? (
              <div className="mt-2 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {copy.preview}
                </p>
                <MarkdownContent
                  content={text}
                  className="text-sm leading-7 text-slate-600"
                />
              </div>
            ) : null}
            <div className="mt-2 flex justify-end">
              <Button type="primary" loading={sending} onClick={() => void onSend()}>
                {copy.send}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
