"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Tabs } from "antd";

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
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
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
          label: <span className="max-[359px]:inline-block max-[359px]:max-w-12 max-[359px]:whitespace-normal max-[359px]:text-center">Related News</span>,
          children: newsPanel,
        },
        { key: "resources", label: "Resources", children: resourcesPanel },
      ]}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        selectedTab === "description" ? "sm-slide-tabs-from-left" : "",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-0.5 sm:[&_.ant-tabs-tab]:px-1 [&_.ant-tabs-tab]:pb-3.5 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-[11px] min-[360px]:[&_.ant-tabs-tab]:text-xs sm:[&_.ant-tabs-tab]:text-sm [&_.ant-tabs-tab]:font-semibold [&_.ant-tabs-tab]:text-[var(--sm-text-secondary)]",
        "[&_.ant-tabs-tab:hover_.ant-tabs-tab-btn]:text-[var(--sm-text)]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-1 min-[360px]:[&_.ant-tabs-tab+.ant-tabs-tab]:ml-2 sm:[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:h-0.5 [&_.ant-tabs-ink-bar]:bg-[var(--sm-primary)]",
      ].join(" ")}
    />
  );
}
