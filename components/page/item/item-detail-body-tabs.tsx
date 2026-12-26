"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  CompactTabLabel,
  EntityDetailSlideTabs,
} from "@/components/page/shared/entity-detail-slide-tabs";

type ItemDetailBodyTabsProps = {
  entityId: string;
  activeTab: "description" | "analytics" | "news" | "resources";
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  resourcesPanel: ReactNode;
  children: ReactNode;
  isPreview: boolean;
};

export function ItemDetailBodyTabs({
  entityId,
  activeTab,
  analyticsPanel,
  newsPanel,
  resourcesPanel,
  children,
  isPreview,
}: ItemDetailBodyTabsProps) {
  const pathname = usePathname()?.replace(/\/$/, "");
  const router = useRouter();
  const descriptionPath = `/item-detail/${encodeURIComponent(entityId)}`;
  const subpage = pathname?.startsWith(`${descriptionPath}/`)
    ? pathname.slice(descriptionPath.length + 1)
    : null;
  const selectedTab = subpage === "analytics" || subpage === "news" || subpage === "resources"
    ? subpage
    : pathname === descriptionPath || subpage ? "description" : activeTab;

  if (isPreview) {
    if (activeTab === "news") return newsPanel;
    if (activeTab === "resources") return resourcesPanel;
    return children;
  }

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
      items={[
        { key: "description", label: "Description", children },
        { key: "analytics", label: "Analytics", children: analyticsPanel },
        {
          key: "news",
          label: <CompactTabLabel maxWidthClass="max-[359px]:max-w-12">Related News</CompactTabLabel>,
          children: newsPanel,
        },
        { key: "resources", label: "Resources", children: resourcesPanel },
      ]}
    />
  );
}
