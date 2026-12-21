"use client";

import React from "react";
import { Statistic, Tooltip } from "antd";

import { UserDirectMessagePanel } from "@/components/page/user/user-direct-message-panel";
import { UserNotificationsPanel } from "@/components/page/user/user-notifications-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { EntityImage } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { StatsRecord } from "@/lib/stingy-mouse-api";

type UserProfilePageProps = {
  userId: string;
  user: Record<string, unknown> | null;
};

function readString(obj: Record<string, unknown> | null, key: string) {
  if (!obj) {
    return null;
  }
  const value = obj[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(obj: Record<string, unknown> | null, key: string) {
  if (!obj) {
    return 0;
  }
  const value = obj[key];
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

const statConfig = [
  { key: "watch", label: "Watching" },
  { key: "message", label: "Message Sent" },
  { key: "pricewatch", label: "Price Watch" },
  { key: "rating", label: "Ratings" },
  { key: "review", label: "Reviews" },
  { key: "news", label: "Posted News" },
];

export function UserProfilePage({ userId, user }: UserProfilePageProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const appMessages = getAppMessages(locale).userProfile;
  const commonMessages = getCommonMessages(locale);
  const name = readString(user, "name") ?? appMessages.defaultName;
  const icon = readString(user, "icon");
  const [stats, setStats] = React.useState<StatsRecord | null>(null);
  const [loadedStatsUserId, setLoadedStatsUserId] = React.useState<string | null>(null);
  const canSeeStats = Boolean(auth.profile);
  const statsTooltip = auth.loading
    ? appMessages.checkingSignin
    : appMessages.loginRequiredStats;
  const statLabels = commonMessages.settings.stats;

  React.useEffect(() => {
    if (!auth.profile) {
      return;
    }

    let cancelled = false;

    void fetchBackendWithAuth<{ data?: StatsRecord }>(
      `/user/stats/${encodeURIComponent(userId)}`,
    )
      .then((response) => {
        if (!cancelled) {
          setStats(unwrapBackendData(response) ?? null);
          setLoadedStatsUserId(userId);
        }
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) {
          setStats(null);
          setLoadedStatsUserId(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [auth.profile, userId]);
  const statsReady = canSeeStats && loadedStatsUserId === userId && stats !== null;

  return (
    <section className="space-y-8">
      <PageIntro
        title={<span className="block -mt-1 text-[1.6rem] sm:text-[1.85rem]">{appMessages.title}</span>}
      />

      <UserNotificationsPanel
        enabled={
          typeof auth.profile?.pkey === "string" && auth.profile.pkey === userId
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="flex items-center gap-5">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[var(--sm-brand-100)] to-[var(--sm-brand-200)] text-4xl font-semibold text-[var(--sm-link)]">
              <EntityImage
                src={icon}
                alt={name}
                width={128}
                height={128}
                unoptimized
                className="h-full w-full object-cover"
                fallback={<span>{name.charAt(0).toUpperCase()}</span>}
              />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">{name}</h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {statConfig.map((entry) => (
              <Tooltip key={entry.key} title={canSeeStats ? undefined : statsTooltip}>
                <div className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5">
                  <Statistic
                    title={statLabels[entry.key as keyof typeof statLabels] ?? entry.label}
                    value={statsReady ? readNumber(stats, entry.key) : "-"}
                  />
                </div>
              </Tooltip>
            ))}
          </div>
        </div>

        <UserDirectMessagePanel userId={userId} userName={name} />
      </div>
    </section>
  );
}
