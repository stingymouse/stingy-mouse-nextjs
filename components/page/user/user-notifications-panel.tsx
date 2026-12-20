"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  dismissNotification,
  formatPriceAlertBadge,
  markAllNotificationsRead,
  resolveNotificationHref,
  useNotifications,
  type NotificationRecord,
} from "@/lib/notifications";

type Props = {
  enabled: boolean;
};

function formatCreatedAt(value: string | null | undefined, locale: string) {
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
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function UserNotificationsPanel({ enabled }: Props) {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).notifications;
  const { notifications } = useNotifications(enabled);

  if (!enabled || notifications.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={messages.title}
      className="mt-6 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {messages.title}
          </h2>
          <p className="mt-1 text-xs text-[var(--sm-text-muted)]">
            {messages.hoverHint}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void markAllNotificationsRead()}
          className="shrink-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] px-2.5 py-1 text-xs text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]"
        >
          {messages.markAllRead}
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {notifications.map((notification: NotificationRecord) => {
          const href = resolveNotificationHref(notification);
          const createdAt = formatCreatedAt(notification.createdAt, locale);
          const alertBadge = formatPriceAlertBadge(notification);
          const rowContent = (
            <>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[var(--sm-text)]">
                  {notification.title}
                  {alertBadge ? (
                    <span className="ml-2 rounded-full bg-[var(--sm-surface)] px-1.5 py-0.5 text-[11px] font-bold text-[#c0392b]">
                      {alertBadge}
                    </span>
                  ) : null}
                </span>
                {notification.message ? (
                  <span className="mt-0.5 block truncate text-xs text-[var(--sm-text-secondary)]">
                    {notification.message}
                  </span>
                ) : null}
              </span>
              {createdAt ? (
                <span className="shrink-0 text-[11px] text-[var(--sm-text-muted)]">
                  {createdAt}
                </span>
              ) : null}
            </>
          );
          const rowClass =
            "flex w-full items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5 text-left transition hover:border-[var(--sm-border-strong)]";

          return (
            <li key={notification.id}>
              {href ? (
                <Link
                  href={href}
                  aria-label={`${messages.title}: ${notification.title}`}
                  onClick={() => dismissNotification(notification.id)}
                  className={`${rowClass} no-underline`}
                >
                  {rowContent}
                </Link>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    dismissNotification(notification.id);
                    router.push("/user-panel");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      dismissNotification(notification.id);
                      router.push("/user-panel");
                    }
                  }}
                  className={`${rowClass} cursor-pointer`}
                >
                  {rowContent}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}