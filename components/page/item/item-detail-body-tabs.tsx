"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Tabs } from "antd";

type ItemDetailBodyTabsProps = {
  entityId: string;
  activeTab: "description" | "analytics" | "news";
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  children: ReactNode;
  isPreview: boolean;
};

export function ItemDetailBodyTabs({
  entityId,
  activeTab,
  analyticsPanel,
  newsPanel,
  children,
  isPreview,
}: ItemDetailBodyTabsProps) {
  const pathname = usePathname()?.replace(/\/$/, "");
  const router = useRouter();
  const descriptionPath = `/item-detail/${encodeURIComponent(entityId)}`;
  const analyticsPath = `${descriptionPath}/analytics`;
  const newsPath = `${descriptionPath}/news`;
  const isItemPath = pathname === descriptionPath || pathname?.startsWith(`${descriptionPath}/`);
  const selectedTab = pathname === newsPath ? "news"
    : pathname === analyticsPath ? "analytics"
    : isItemPath ? "description" : activeTab;

  if (isPreview) {
    return activeTab === "news" ? newsPanel : children;
  }

  return (
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
      onChange={(nextTab) => {
        const nextPath = nextTab === "news" ? newsPath : nextTab === "analytics" ? analyticsPath : descriptionPath;
        const href = `${nextPath}${window.location.search}`;
        // Load the server-backed list before switching to it with history alone.
        if (nextTab === "news" && activeTab !== "news") {
          router.push(href, { scroll: false });
          return;
        }
        window.history.pushState(null, "", href);
      }}
      items={[
        { key: "description", label: "Description", children },
        { key: "analytics", label: "Analytics", children: analyticsPanel },
        { key: "news", label: "Related News", children: newsPanel },
      ]}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        selectedTab === "description" ? "sm-slide-tabs-from-left" : "",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-1 [&_.ant-tabs-tab]:pb-3.5 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-xs sm:[&_.ant-tabs-tab]:text-sm [&_.ant-tabs-tab]:font-semibold [&_.ant-tabs-tab]:text-[var(--sm-text-secondary)]",
        "[&_.ant-tabs-tab:hover_.ant-tabs-tab-btn]:text-[var(--sm-text)]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-2 sm:[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:h-0.5 [&_.ant-tabs-ink-bar]:bg-[var(--sm-primary)]",
      ].join(" ")}
    />
  );
}
