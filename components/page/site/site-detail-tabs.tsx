"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tabs } from "antd";

import type { SitePrimaryTab } from "./site-detail-page.helpers";

const siteSections: Array<{ view: SitePrimaryTab; label: string }> = [
  { view: "categories", label: "General" },
  { view: "analytics", label: "Analytics" },
  { view: "news", label: "Related News" },
];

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
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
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
        label: (
          <span className="max-[359px]:inline-block max-[359px]:max-w-16 max-[359px]:whitespace-normal max-[359px]:text-center">
            {label}
          </span>
        ),
        children: panels[view],
      }))}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        selectedTab === "categories" ? "sm-slide-tabs-from-left" : "",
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
