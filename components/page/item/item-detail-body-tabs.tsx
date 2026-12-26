"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  CompactTabLabel,
  EntityDetailSlideTabs,
} from "@/components/page/shared/entity-detail-slide-tabs";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";

type ItemDetailBodyTabsProps = {
  entityId: string;
  activeTab: "description" | "analytics" | "news" | "resources" | "scraping";
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  resourcesPanel: ReactNode;
  scrapingPanel?: ReactNode;
  showScrapingTab?: boolean;
  children: ReactNode;
  isPreview: boolean;
};

export function ItemDetailBodyTabs({
  entityId,
  activeTab,
  analyticsPanel,
  newsPanel,
  resourcesPanel,
  scrapingPanel,
  showScrapingTab = false,
  children,
  isPreview,
}: ItemDetailBodyTabsProps) {
  const locale = useLocaleOrDefault();
  const tabCopy = getEntityDetailMessages(locale).itemDetail.tabs;
  const pathname = usePathname()?.replace(/\/$/, "");
  const router = useRouter();
  const descriptionPath = `/item-detail/${encodeURIComponent(entityId)}`;
  const subpage = pathname?.startsWith(`${descriptionPath}/`)
    ? pathname.slice(descriptionPath.length + 1)
    : null;
  const isScrapingRoute = subpage === "scraping" || activeTab === "scraping";
  const selectedTab =
    subpage === "analytics" ||
    subpage === "news" ||
    subpage === "resources" ||
    (subpage === "scraping" && showScrapingTab)
      ? subpage
      : pathname === descriptionPath || subpage
        ? "description"
        : activeTab === "scraping" && !showScrapingTab
          ? "description"
          : activeTab;

  if (isPreview) {
    if (activeTab === "news") return newsPanel;
    if (activeTab === "resources") return resourcesPanel;
    return children;
  }

  if (isScrapingRoute && !showScrapingTab && scrapingPanel) {
    return <>{scrapingPanel}</>;
  }

  const tabItems = [
    { key: "description", label: tabCopy.description, children },
    { key: "analytics", label: tabCopy.analytics, children: analyticsPanel },
    {
      key: "news",
      label: (
        <CompactTabLabel maxWidthClass="max-[359px]:max-w-12">
          {tabCopy.news}
        </CompactTabLabel>
      ),
      children: newsPanel,
    },
    { key: "resources", label: tabCopy.resources, children: resourcesPanel },
    ...(showScrapingTab && scrapingPanel
      ? [{ key: "scraping", label: tabCopy.scraping, children: scrapingPanel }]
      : []),
  ];

  return (
    <EntityDetailSlideTabs
      activeKey={selectedTab}
      slideFromLeft={selectedTab === "description"}
      onChange={(nextTab) => {
        const nextPath = nextTab === "description" ? descriptionPath : `${descriptionPath}/${nextTab}`;
        const href = `${nextPath}${window.location.search}`;
        // Load server-backed tabs before switching to them with history alone.
        if ((nextTab === "news" || nextTab === "resources") && activeTab !== nextTab) {
          router.push(href, { scroll: false });
          return;
        }
        window.history.pushState(null, "", href);
      }}
      items={tabItems}
    />
  );
}
