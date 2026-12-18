"use client";

import Link from "next/link";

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

  // Guests never see this control: creating or requesting an event both
  // require an account. Hidden while auth is still loading too, so the
  // button cannot flash and disappear once the session resolves.
  if (!auth.profile) {
    return null;
  }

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

  return (
    <Link
      href="/entity-create/event"
      className="inline-flex h-9 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] px-3.5 text-sm font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-primary)]"
    >
      {messages.request}
    </Link>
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
