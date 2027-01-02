"use client";

import React from "react";
import { usePathname } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PageIntro } from "@/components/page/shared/page-intro";
import { NotificationPreferenceSwitches } from "@/components/page/user/notification-preference-switches";
import { UserNotificationsCenter } from "@/components/page/user/user-notifications-center";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { buildLoginHref } from "@/lib/auth-redirect";
import { useNotifications } from "@/lib/notifications";

export function UserNotificationsPageClient() {
  const auth = useAuth();
  const pathname = usePathname();
  const locale = useLocaleOrDefault();
  const messages = getCommonMessages(locale).notifications;
  const isAuthenticated = Boolean(auth.user || auth.profile);
  const { unreadCount, loaded } = useNotifications(Boolean(auth.profile));

  if (auth.loading) {
    return (
      <section aria-busy="true" className="space-y-5">
        <div className="sm-card space-y-3 p-6">
          <div className="h-4 w-28 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
          <div className="h-7 w-56 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
        </div>
        <div className="sm-card space-y-3 p-6">
          <div className="h-10 w-64 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
          <div className="h-20 w-full animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
          <div className="h-20 w-full animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    const loginHref = buildLoginHref(pathname || "/notifications");
    return (
      <div className="mx-auto w-full max-w-2xl py-8">
        <EmptyStateCard
          action={
            <AppButtonLink href={loginHref} type="primary" size="large">
              {messages.signInCta}
            </AppButtonLink>
          }
        >
          <h1 className="text-lg font-semibold text-[var(--sm-text)]">
            {messages.signInTitle}
          </h1>
          <p className="mt-2 text-sm text-[var(--sm-text-secondary)]">
            {messages.signInDescription}
          </p>
        </EmptyStateCard>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        subtitle={
          loaded ? (
            <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
              {formatMessage(messages.unreadCount, {
                count: unreadCount.toLocaleString(),
              })}
            </span>
          ) : undefined
        }
        description={messages.pageDescription}
        aside={<NotificationPreferenceSwitches size="default" />}
        compact
      />

      <UserNotificationsCenter />
    </section>
  );
}
