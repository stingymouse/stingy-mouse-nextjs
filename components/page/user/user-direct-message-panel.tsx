"use client";

import Link from "next/link";
import { Button, Input, message } from "antd";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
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

function formatTimestamp(value: string | undefined) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", {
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
  const [messages, setMessages] = React.useState<MessageRecord[]>([]);
  const [text, setText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sending, setSending] = React.useState(false);

  const loadMessages = React.useCallback(async () => {
    if (!auth.profile) {
      setMessages([]);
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

      setMessages(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error("We couldn't load this conversation.");
    } finally {
      setLoading(false);
    }
  }, [auth.profile, userId]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadMessages();
    }, 0);

    return () => window.clearTimeout(timeoutId);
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
      void loadMessages();
      message.success("Message sent.");
    } catch (error) {
      console.error(error);
      message.error("We couldn't send that message.");
    } finally {
      setSending(false);
    }
  }, [loadMessages, text, userId]);

  return (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Direct Message</h2>
        </div>
      </div>

      {!auth.profile && !auth.loading ? (
        <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
          Sign in to message {userName}.
          {" "}
          <Link href="/login" className="font-medium text-[#007c83] underline">
            Open login
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 max-h-[26rem] space-y-4 overflow-y-auto rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading messages…</p>
            ) : messages.length > 0 ? (
              messages.map((entry) => {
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
                        {formatTimestamp(entry.timestamp)}
                      </p>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">
                No messages yet. Start the conversation below.
              </p>
            )}
          </div>

          <div className="mt-4">
            <Input.TextArea
              rows={5}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={`Send a message to ${userName} (Markdown supported)`}
            />
            {text.trim() ? (
              <div className="mt-2 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Preview
                </p>
                <MarkdownContent
                  content={text}
                  className="text-sm leading-7 text-slate-600"
                />
              </div>
            ) : null}
            <div className="mt-2 flex justify-end">
              <Button type="primary" loading={sending} onClick={() => void onSend()}>
                Send
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
