"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import {
  CompactTabLabel,
  EntityDetailSlideTabs,
} from "@/components/page/shared/entity-detail-slide-tabs";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";

import type { SitePrimaryTab } from "./site-detail-page.helpers";

type SiteDetailTabsProps = {
  entityId: string;
  activeTab: SitePrimaryTab;
  generalHref: string;
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  children: ReactNode;
};

export function SiteDetailTabs({
  entityId,
  activeTab,
  generalHref,
  analyticsPanel,
  newsPanel,
  children,
}: SiteDetailTabsProps) {
  const locale = useLocaleOrDefault();
  const tabCopy = getEntityDetailMessages(locale).siteDetail.tabs;
  const siteSections: Array<{ view: SitePrimaryTab; label: string }> = [
    { view: "categories", label: tabCopy.general },
    { view: "analytics", label: tabCopy.analytics },
    { view: "news", label: tabCopy.news },
  ];
  const pathname = usePathname()?.replace(/\/$/, "");
  const basePath = `/site-detail/${encodeURIComponent(entityId)}`;
  const subpage = pathname?.startsWith(`${basePath}/`)
    ? pathname.slice(basePath.length + 1).split("/")[0]
    : undefined;
  const selectedTab: SitePrimaryTab =
    subpage === "analytics"
      ? "analytics"
      : subpage === "news"
        ? "news"
        : pathname === basePath || subpage
          ? activeTab === "news" && pathname === basePath
            ? "news"
            : "categories"
          : activeTab;

  const panels: Record<SitePrimaryTab, ReactNode> = {
    categories: children,
    analytics: analyticsPanel,
    news: newsPanel,
  };

  return (
    <EntityDetailSlideTabs
      activeKey={selectedTab}
      slideFromLeft={selectedTab === "categories"}
      onChange={(nextTab) => {
        const section = siteSections.find(({ view }) => view === nextTab);
        if (!section) return;

        const href =
          section.view === "categories"
            ? generalHref
            : `${basePath}/${section.view}`;
        window.history.pushState(null, "", href);
      }}
      items={siteSections.map(({ view, label }) => ({
        key: view,
        label: <CompactTabLabel maxWidthClass="max-[359px]:max-w-16">{label}</CompactTabLabel>,
        children: panels[view],
      }))}
    />
  );
}
