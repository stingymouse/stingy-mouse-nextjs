"use client";

import { CompassOutlined, HomeOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import React from "react";

import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { MemberHomeDashboard } from "@/components/page/home/member-home-dashboard";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { HomeMacroSnapshot } from "@/lib/macro-data";
import type { HomeDashboardData } from "@/lib/stingy-mouse-api";
import { cn } from "@/lib/utils";

export type HomeViewMode = "personal" | "public";

type HomePageClientProps = {
  data: HomeDashboardData;
  macro?: HomeMacroSnapshot | null;
  initialView?: HomeViewMode;
  initialSection?: string | null;
  initialTab?: string | null;
  initialWatchItemId?: string | null;
};

export function HomePageClient({
  data,
  macro,
  initialView = "personal",
  initialSection = null,
  initialTab = null,
  initialWatchItemId = null,
}: HomePageClientProps) {
  const auth = useAuth();
  const router = useRouter();
  const { locale } = useLocale();
  const switcherMessages = getAppMessages(locale).home.viewSwitcher;

  const [viewOverride, setViewOverride] = React.useState<{
    base: HomeViewMode;
    value: HomeViewMode;
  } | null>(null);
  const viewMode =
    viewOverride && viewOverride.base === initialView
      ? viewOverride.value
      : initialView;

  const handleSelectView = React.useCallback(
    (next: HomeViewMode) => {
      setViewOverride({ base: initialView, value: next });
      router.replace(next === "public" ? "/home?view=public" : "/home", {
        scroll: false,
      });
    },
    [initialView, router],
  );

  // Guests (and initial SSR before client auth hydrates) always see the
  // public overview with zero layout shift.
  if (!auth.profile) {
    return <HomeAnalyticsSection data={data} macro={macro} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label={switcherMessages.navAria}
          className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-1 shadow-xs"
        >
          <button
            type="button"
            aria-pressed={viewMode === "personal"}
            onClick={() => handleSelectView("personal")}
            className={cn(
              "relative inline-flex min-h-[34px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[var(--sm-radius-sm)] border px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
              viewMode === "personal"
                ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                : "border-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            <HomeOutlined aria-hidden="true" className="text-xs" />
            <span>{switcherMessages.personal}</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "public"}
            onClick={() => handleSelectView("public")}
            className={cn(
              "relative inline-flex min-h-[34px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[var(--sm-radius-sm)] border px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
              viewMode === "public"
                ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                : "border-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            <CompassOutlined aria-hidden="true" className="text-xs" />
            <span>{switcherMessages.publicOverview}</span>
          </button>
        </nav>

        <p className="m-0 text-xs text-[var(--sm-text-muted)]">
          {switcherMessages.publicHint}
        </p>
      </div>

      {viewMode === "public" ? (
        <HomeAnalyticsSection data={data} macro={macro} />
      ) : (
        <MemberHomeDashboard
          initialSection={initialSection}
          initialTab={initialTab}
          initialWatchItemId={initialWatchItemId}
          onOpenPublicOverview={() => handleSelectView("public")}
        />
      )}
    </div>
  );
}
