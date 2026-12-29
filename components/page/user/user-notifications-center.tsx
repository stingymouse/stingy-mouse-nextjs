"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellOutlined,
  CheckOutlined,
  MessageOutlined,
  ReloadOutlined,
  ShopOutlined,
  TagOutlined,
} from "@ant-design/icons";
import { Alert, Button, Spin } from "antd";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  dismissNotification,
  formatPriceAlertBadge,
  markAllNotificationsRead,
  refreshNotifications,
  resolveNotificationHref,
  useNotifications,
  type NotificationRecord,
} from "@/lib/notifications";

type NotificationFilterKey = "all" | "user" | "price_alert" | "site_news" | "other";

type UserNotificationsCenterProps = {
  embedded?: boolean;
};

function normalizeFilterGroup(kind: string): Exclude<NotificationFilterKey, "all"> {
  if (kind === "user") return "user";
  if (kind === "price_alert") return "price_alert";
  if (kind === "site_news") return "site_news";
  return "other";
}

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

export function UserNotificationsCenter({
  embedded = false,
}: UserNotificationsCenterProps) {
  const auth = useAuth();
  const router = useRouter();
  const locale = useLocaleOrDefault();
  const messages = getCommonMessages(locale).notifications;
  const enabled = Boolean(auth.profile);
  const { notifications, unreadCount, loaded } = useNotifications(enabled);
  const [activeFilter, setActiveFilter] =
    React.useState<NotificationFilterKey>("all");
  const [refreshing, setRefreshing] = React.useState(false);

  const profileNotification =
    auth.profile && typeof auth.profile === "object" && "notification" in auth.profile
      ? (auth.profile as { notification?: unknown }).notification
      : undefined;
  const inAppMuted =
    Boolean(auth.profile) &&
    profileNotification !== 1 &&
    profileNotification !== "1" &&
    profileNotification !== true;

  const counts = React.useMemo(() => {
    const next: Record<NotificationFilterKey, number> = {
      all: notifications.length,
      user: 0,
      price_alert: 0,
      site_news: 0,
      other: 0,
    };
    for (const entry of notifications) {
      next[normalizeFilterGroup(entry.kind)] += 1;
    }
    return next;
  }, [notifications]);

  const filteredNotifications = React.useMemo(() => {
    if (activeFilter === "all") {
      return notifications;
    }
    return notifications.filter(
      (entry) => normalizeFilterGroup(entry.kind) === activeFilter,
    );
  }, [activeFilter, notifications]);

  const handleRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshNotifications();
    } finally {
      setRefreshing(false);
    }
  }, []);

  const filterOptions: Array<{ key: NotificationFilterKey; label: string }> = [
    { key: "all", label: messages.filterAll },
    { key: "user", label: messages.filterMessages },
    { key: "price_alert", label: messages.filterPriceAlerts },
    { key: "site_news", label: messages.filterSiteNews },
    { key: "other", label: messages.filterOther },
  ];

  const getKindMeta = (kind: string) => {
    switch (kind) {
      case "user":
        return {
          label: messages.kindMessage,
          icon: <MessageOutlined aria-hidden="true" />,
        };
      case "price_alert":
        return {
          label: messages.kindPriceAlert,
          icon: <TagOutlined aria-hidden="true" />,
        };
      case "site_news":
        return {
          label: messages.kindSiteNews,
          icon: <ShopOutlined aria-hidden="true" />,
        };
      default:
        return {
          label: messages.kindOther,
          icon: <BellOutlined aria-hidden="true" />,
        };
    }
  };

  return (
    <div className={embedded ? "space-y-4" : "sm-card space-y-5 p-5 sm:p-6"}>
      {inAppMuted ? (
        <Alert
          type="info"
          showIcon
          title={messages.mutedBanner}
          action={
            <Link
              href={
                embedded
                  ? "#notification-preferences"
                  : "/user-panel#notification-preferences"
              }
              className="whitespace-nowrap text-xs font-semibold text-[var(--sm-link)] hover:underline"
            >
              {messages.manageSettings}
            </Link>
          }
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-3">
        <div
          role="group"
          aria-label={messages.title}
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterOptions.map((option) => {
            const count = counts[option.key];
            const isActive = activeFilter === option.key;
            if (option.key !== "all" && count === 0 && !isActive) {
              return null;
            }
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(option.key)}
                className={[
                  "cursor-pointer rounded-[var(--sm-radius-pill)] border px-3 py-1 text-xs font-semibold transition",
                  isActive
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                {option.label}
                <span className="sm-numeral ml-1.5 opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {embedded ? (
            <Link
              href="/notifications"
              className="text-xs font-semibold text-[var(--sm-link)] hover:underline"
            >
              {messages.openFullPage} →
            </Link>
          ) : null}
          <Button
            size="small"
            icon={<ReloadOutlined aria-hidden="true" />}
            loading={refreshing}
            onClick={() => void handleRefresh()}
          >
            {messages.refresh}
          </Button>
          {unreadCount > 0 ? (
            <Button
              size="small"
              type="primary"
              ghost
              icon={<CheckOutlined aria-hidden="true" />}
              onClick={() => void markAllNotificationsRead()}
            >
              {messages.markAllRead}
            </Button>
          ) : null}
        </div>
      </div>

      {!loaded ? (
        <div className="flex justify-center py-12">
          <Spin />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <EmptyStateCard>
          <p className="m-0 text-base font-semibold text-[var(--sm-text)]">
            {messages.emptyTitle}
          </p>
          <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
            {activeFilter === "all"
              ? messages.emptyDescription
              : messages.emptyFiltered}
          </p>
        </EmptyStateCard>
      ) : (
        <ul className="m-0 list-none space-y-2.5 p-0">
          {filteredNotifications.map((notification: NotificationRecord) => {
            const href = resolveNotificationHref(notification);
            const createdAt = formatCreatedAt(notification.createdAt, locale);
            const alertBadge = formatPriceAlertBadge(notification);
            const kindMeta = getKindMeta(notification.kind);

            const body = (
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)] text-sm text-[var(--sm-link)]">
                  {kindMeta.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text-muted)]">
                      {kindMeta.label}
                    </span>
                    {alertBadge ? (
                      <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                        {alertBadge}
                      </span>
                    ) : null}
                    {createdAt ? (
                      <span className="text-[11px] text-[var(--sm-text-muted)]">
                        {createdAt}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 mb-0 text-sm font-semibold text-[var(--sm-text)]">
                    {notification.title}
                  </p>
                  {notification.message ? (
                    <p className="mt-0.5 mb-0 line-clamp-2 text-xs text-[var(--sm-text-secondary)]">
                      {notification.message}
                    </p>
                  ) : null}
                </div>
              </div>
            );

            return (
              <li
                key={notification.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5 transition hover:border-[var(--sm-border-strong)]"
              >
                {href ? (
                  <Link
                    href={href}
                    aria-label={`${messages.title}: ${notification.title}`}
                    onClick={() => dismissNotification(notification.id)}
                    className="min-w-0 flex-1 no-underline"
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      dismissNotification(notification.id);
                      router.push("/user-panel");
                    }}
                    className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left"
                  >
                    {body}
                  </button>
                )}

                <Button
                  size="small"
                  icon={<CheckOutlined aria-hidden="true" />}
                  aria-label={`${messages.markRead}: ${notification.title}`}
                  onClick={() => dismissNotification(notification.id)}
                >
                  {messages.markRead}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {loaded && unreadCount > 0 ? (
        <p className="m-0 text-xs text-[var(--sm-text-muted)]">
          {formatMessage(messages.unreadCount, {
            count: unreadCount.toLocaleString(),
          })}{" "}
          · {messages.hoverHint}
        </p>
      ) : null}
    </div>
  );
}
