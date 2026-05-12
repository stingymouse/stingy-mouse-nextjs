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
        className="rounded-full border border-[#00989b] px-4 py-2 text-sm font-medium text-[#007c83] transition hover:bg-[#f0fbfb]"
      >
        {messages.create}
      </Link>
    );
  }

  if (canRequestEvents) {
    return (
      <Link
        href="/entity-create/event"
        className="rounded-full border border-[#00989b] px-4 py-2 text-sm font-medium text-[#007c83] transition hover:bg-[#f0fbfb]"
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
          className="cursor-not-allowed rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-400"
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
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={previousMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        {messages.prev}
      </Link>
      <Link
        href={currentMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        {messages.today}
      </Link>
      <Link
        href={nextMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        {messages.next}
      </Link>
    </div>
  );
}
