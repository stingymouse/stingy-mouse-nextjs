"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useRouter } from "next/navigation";
import React from "react";

import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { MemberHomeDashboard } from "@/components/page/home/member-home-dashboard";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { HomeMacroSnapshot } from "@/lib/macro-data";
import type { HomeDashboardData } from "@/lib/stingy-mouse-api";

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

  if (viewMode === "public") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Button
            type="default"
            icon={<ArrowLeftOutlined aria-hidden="true" />}
            onClick={() => handleSelectView("personal")}
            className="!rounded-[var(--sm-radius-md)] !font-semibold"
          >
            {switcherMessages.personal}
          </Button>
          <span className="text-xs font-medium text-[var(--sm-text-muted)]">
            {switcherMessages.publicOverview} · {switcherMessages.publicHint}
          </span>
        </div>
        <HomeAnalyticsSection data={data} macro={macro} />
      </div>
    );
  }

  return (
    <MemberHomeDashboard
      initialSection={initialSection}
      initialTab={initialTab}
      initialWatchItemId={initialWatchItemId}
      onOpenPublicOverview={() => handleSelectView("public")}
    />
  );
}
