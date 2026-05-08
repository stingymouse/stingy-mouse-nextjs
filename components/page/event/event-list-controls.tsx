"use client";

import Link from "next/link";
import { Tooltip } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import { canModerateEntities } from "@/lib/entity-management";

type EventListControlsProps = {
  previousMonthHref: string;
  currentMonthHref: string;
  nextMonthHref: string;
};

export function EventCreateAction() {
  const auth = useAuth();
  const canManageEvents = canModerateEntities(auth.profile);

  if (canManageEvents) {
    return (
      <Link
        href="/entity-create/event"
        className="rounded-full border border-[#00989b] px-4 py-2 text-sm font-medium text-[#007c83] transition hover:bg-[#f0fbfb]"
      >
        Create event
      </Link>
    );
  }

  return (
    <Tooltip
      title={
        auth.loading
          ? "Checking sign-in status..."
          : auth.profile
            ? "Moderator or admin access is required to create events."
            : "Signing in is required to create an event."
      }
    >
      <span>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="cursor-not-allowed rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-400"
        >
          {auth.loading ? "Checking sign-in..." : "Create event"}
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
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Link
        href={previousMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        ← Prev
      </Link>
      <Link
        href={currentMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        Today
      </Link>
      <Link
        href={nextMonthHref}
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        Next →
      </Link>
    </div>
  );
}
