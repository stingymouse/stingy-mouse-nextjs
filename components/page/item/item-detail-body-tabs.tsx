"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Tabs } from "antd";

type ItemDetailBodyTabsProps = {
  entityId: string;
  activeTab: "description" | "analytics";
  analyticsPanel: ReactNode;
  children: ReactNode;
  isPreview: boolean;
};

export function ItemDetailBodyTabs({
  entityId,
  activeTab,
  analyticsPanel,
  children,
  isPreview,
}: ItemDetailBodyTabsProps) {
  const pathname = usePathname()?.replace(/\/$/, "");
  const descriptionPath = `/item-detail/${encodeURIComponent(entityId)}`;
  const analyticsPath = `${descriptionPath}/analytics`;
  const isItemPath = pathname === descriptionPath || pathname?.startsWith(`${descriptionPath}/`);
  const selectedTab = isItemPath ? (pathname === analyticsPath ? "analytics" : "description") : activeTab;

  if (isPreview) {
    return children;
  }

  return (
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
      onChange={(nextTab) => {
        const nextPath = nextTab === "analytics" ? analyticsPath : descriptionPath;
        window.history.pushState(null, "", `${nextPath}${window.location.search}`);
      }}
      items={[
        { key: "description", label: "Description", children },
        { key: "analytics", label: "Analytics", children: analyticsPanel },
      ]}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        selectedTab === "description" ? "sm-slide-tabs-from-left" : "",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-1 [&_.ant-tabs-tab]:pb-3.5 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-sm [&_.ant-tabs-tab]:font-semibold [&_.ant-tabs-tab]:text-[var(--sm-text-secondary)]",
        "[&_.ant-tabs-tab:hover_.ant-tabs-tab-btn]:text-[var(--sm-text)]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:h-0.5 [&_.ant-tabs-ink-bar]:bg-[var(--sm-primary)]",
      ].join(" ")}
    />
  );
}
