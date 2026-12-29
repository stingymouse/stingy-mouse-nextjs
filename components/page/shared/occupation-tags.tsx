"use client";

import React from "react";

import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { type SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";

type UserTypeRecord = {
  pkey?: unknown;
  name?: unknown;
};

function readConditionIds(conditions: unknown): string[] {
  if (!Array.isArray(conditions)) {
    return [];
  }

  return conditions.filter(
    (entry): entry is string =>
      typeof entry === "string" && entry.trim().length > 0,
  );
}

/**
 * Resolves User_type pkeys (news `buying_condition` entries) to display names.
 * Fetch is skipped when `enabled` is false so pages without tagged news do
 * not hit the endpoint.
 */
export function useUserTypeNames(enabled: boolean) {
  const [names, setNames] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    fetchBackendWithAuth<{ data?: UserTypeRecord[] }>("/user-type/")
      .then((response) => {
        const data = unwrapBackendData(response);
        if (cancelled || !Array.isArray(data)) {
          return;
        }

        const nextNames: Record<string, string> = {};
        data.forEach((entry) => {
          if (
            entry &&
            typeof entry.pkey === "string" &&
            typeof entry.name === "string" &&
            entry.name.trim().length > 0
          ) {
            nextNames[entry.pkey] = entry.name.trim();
          }
        });

        setNames(nextNames);
      })
      .catch(() => {
        // Tags stay hidden when the user-type lookup fails.
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return names;
}

type OccupationTagsProps = {
  conditions?: unknown;
  viewerType?: string | null;
  names?: Record<string, string>;
  locale: SupportedLocale;
  className?: string;
};

/**
 * Chips naming the occupations a deal is restricted to (e.g. "Military").
 * Everyone sees a neutral chip; signed-in viewers whose occupation matches
 * get the highlighted eligible variant. Conditions without a resolvable
 * name are skipped.
 */
export function OccupationTags({
  conditions,
  viewerType,
  names,
  locale,
  className,
}: OccupationTagsProps) {
  const messages = getNewsDetailMessages(locale);
  const tagged = readConditionIds(conditions)
    .map((id) => ({ id, name: names?.[id] }))
    .filter(
      (entry): entry is { id: string; name: string } => Boolean(entry.name),
    );

  if (tagged.length === 0) {
    return null;
  }

  return (
    <div className={className ?? "flex flex-wrap gap-1.5"}>
      {tagged.map(({ id, name }) => {
        const eligible = viewerType != null && viewerType === id;

        return (
          <span
            key={id}
            className={
              eligible
                ? "inline-flex items-center whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/35"
                : "inline-flex items-center whitespace-nowrap rounded-full bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--sm-text-secondary)] ring-1 ring-inset ring-[var(--sm-border-strong)]"
            }
          >
            {eligible ? messages.page.occupationEligible(name) : name}
          </span>
        );
      })}
    </div>
  );
}