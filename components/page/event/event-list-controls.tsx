"use client";

import Link from "next/link";
import { Tooltip } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { canModerateEntities } from "@/lib/entity-management";

type EventListControlsProps = {
  previousMonthHref: string;
  currentMonthHref: string;
  nextMonthHref: string;
};

export function EventCreateAction() {
  const auth = useAuth();
  const { locale } = useLocale();
  const messages = getAppMessages(locale).eventsPage.controls;
  const canManageEvents = canModerateEntities(auth.profile);
  const canRequestEvents = Boolean(auth.profile) && !canManageEvents;

  if (canManageEvents) {
    return (
      <Link
        href="/entity-create/event"
        className="inline-flex h-9 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-primary)] bg-[var(--sm-primary)] px-3.5 text-sm font-semibold text-[var(--sm-primary-contrast)] transition hover:border-[var(--sm-primary-hover)] hover:bg-[var(--sm-primary-hover)]"
      >
        {messages.create}
      </Link>
    );
  }

  if (canRequestEvents) {
    return (
      <Link
        href="/entity-create/event"
        className="inline-flex h-9 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] px-3.5 text-sm font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-primary)]"
      >
        {messages.request}
      </Link>
    );
  }

  return (
    <Tooltip
      title={
        auth.loading
          ? messages.createCheckingTooltip
          : messages.createSigninRequired
      }
    >
      <span>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex h-9 cursor-not-allowed items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-3.5 text-sm font-medium text-[var(--sm-text-secondary)] opacity-75"
        >
          {auth.loading ? messages.createChecking : messages.create}
        </button>
      </span>
    </Tooltip>
  );
}

export function EventListControls({
  previousMonthHref,
  currentMonthHref,
  nextMonthHref,
}: EventListControlsProps) {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).eventsPage.controls;

  return (
    <div className="inline-flex items-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
      <Link
        href={previousMonthHref}
        className="inline-flex h-9 items-center border-r border-[var(--sm-border)] px-3 text-sm font-semibold text-[var(--sm-text-secondary)] transition hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
      >
        {messages.prev}
      </Link>
      <Link
        href={currentMonthHref}
        className="inline-flex h-9 items-center border-r border-[var(--sm-border)] px-3 text-sm font-semibold text-[var(--sm-text)] transition hover:bg-[var(--sm-surface-subtle)]"
      >
        {messages.today}
      </Link>
      <Link
        href={nextMonthHref}
        className="inline-flex h-9 items-center px-3 text-sm font-semibold text-[var(--sm-text-secondary)] transition hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
      >
        {messages.next}
      </Link>
    </div>
  );
}
