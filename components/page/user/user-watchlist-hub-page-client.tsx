"use client";

import { useSearchParams } from "next/navigation";
import * as React from "react";

import {
  CompactTabLabel,
  EntityDetailSlideTabs,
} from "@/components/page/shared/entity-detail-slide-tabs";
import { UserBrandWatchlistPageClient } from "@/components/page/user/user-brand-watchlist-page-client";
import { UserSiteWatchlistPageClient } from "@/components/page/user/user-site-watchlist-page-client";
import { UserWatchlistPageClient } from "@/components/page/user/user-watchlist-page-client";
import { WatchlistSignIn } from "@/components/page/user/watchlist-page-parts";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

export type WatchlistHubTab = "item" | "site" | "brand";

export function normalizeWatchlistHubTab(
  value: string | null | undefined,
): WatchlistHubTab | null {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "item" || normalized === "items") {
    return "item";
  }
  if (normalized === "site" || normalized === "sites") {
    return "site";
  }
  if (normalized === "brand" || normalized === "brands") {
    return "brand";
  }
  return null;
}

export function UserWatchlistHubPageClient({
  initialTab,
}: {
  initialTab?: WatchlistHubTab;
} = {}) {
  const auth = useAuth();
  const { locale } = useLocale();
  const searchParams = useSearchParams();
  const common = getCommonMessages(locale);
  const messages = common.watchlistHub;

  const queryTab = normalizeWatchlistHubTab(searchParams?.get("tab"));
  const defaultTab: WatchlistHubTab = queryTab ?? initialTab ?? "item";
  const sourceKey = `${queryTab ?? ""}:${initialTab ?? ""}`;
  const [overrideState, setOverrideState] = React.useState<{
    source: string;
    tab: WatchlistHubTab;
  } | null>(null);
  const selectedTab: WatchlistHubTab =
    overrideState && overrideState.source === sourceKey
      ? overrideState.tab
      : defaultTab;

  if (!auth.profile) {
    return (
      <WatchlistSignIn
        dataComponent="UserWatchlistHubPage"
        prompt={messages.signInPrompt}
        openLogin={common.header.openLogin}
      />
    );
  }

  function handleTabChange(nextKey: string) {
    const nextTab = normalizeWatchlistHubTab(nextKey) ?? "item";
    setOverrideState({ source: sourceKey, tab: nextTab });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/watchlist?tab=${nextTab}`);
    }
  }

  const tabItems = [
    {
      key: "item",
      label: <CompactTabLabel>{messages.tabItems}</CompactTabLabel>,
      children:
        selectedTab === "item" ? <UserWatchlistPageClient embedded /> : null,
    },
    {
      key: "site",
      label: <CompactTabLabel>{messages.tabSites}</CompactTabLabel>,
      children:
        selectedTab === "site" ? (
          <UserSiteWatchlistPageClient embedded />
        ) : null,
    },
    {
      key: "brand",
      label: <CompactTabLabel>{messages.tabBrands}</CompactTabLabel>,
      children:
        selectedTab === "brand" ? (
          <UserBrandWatchlistPageClient embedded />
        ) : null,
    },
  ];

  return (
    <div
      data-component="UserWatchlistHubPage"
      className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6"
    >
      <div className="mb-5">
        <h1 className="m-0 text-2xl font-semibold tracking-tight text-[var(--sm-text)]">
          {messages.title}
        </h1>
      </div>

      <EntityDetailSlideTabs
        activeKey={selectedTab}
        onChange={handleTabChange}
        items={tabItems}
      />
    </div>
  );
}
