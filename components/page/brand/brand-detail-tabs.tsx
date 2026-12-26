"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tabs } from "antd";

import { buildBrandPath } from "./brand-detail-helpers";
import type { BrandPrimaryTab } from "./brand-detail-page.helpers";

const brandSections: Array<{ view: BrandPrimaryTab; label: string }> = [
  { view: "general", label: "General" },
  { view: "catalog", label: "Catalog" },
  { view: "analytics", label: "Analytics" },
  { view: "news", label: "Related News" },
];

type BrandDetailTabsProps = {
  entityId: string;
  activeTab: BrandPrimaryTab;
  generalHref: string;
  catalogPanel: ReactNode;
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  children: ReactNode;
};

export function BrandDetailTabs({
  entityId,
  activeTab,
  generalHref,
  catalogPanel,
  analyticsPanel,
  newsPanel,
  children,
}: BrandDetailTabsProps) {
  const pathname = usePathname()?.replace(/\/$/, "");
  const baseHref = buildBrandPath(entityId, "info");
  const subpage = pathname?.startsWith(`${baseHref}/`)
    ? pathname.slice(baseHref.length + 1).split("/")[0]
    : undefined;
  const selectedTab: BrandPrimaryTab =
    subpage === "analytics" || subpage === "analystics"
      ? "analytics"
      : subpage === "news"
        ? "news"
        : subpage === "catalog"
          ? "catalog"
          : pathname === baseHref || subpage
            ? "general"
            : activeTab;
  const panels: Record<BrandPrimaryTab, ReactNode> = {
    general: children,
    catalog: catalogPanel,
    analytics: analyticsPanel,
    news: newsPanel,
  };

  return (
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
      onChange={(nextTab) => {
        const section = brandSections.find(({ view }) => view === nextTab);
        if (!section) return;

        const href =
          section.view === "general"
            ? generalHref
            : buildBrandPath(entityId, section.view);
        window.history.pushState(null, "", `${href}${window.location.search}`);
      }}
      items={brandSections.map(({ view, label }) => ({
        key: view,
        label: (
          <span className="max-[359px]:inline-block max-[359px]:max-w-14 max-[359px]:whitespace-normal max-[359px]:text-center">
            {label}
          </span>
        ),
        children: panels[view],
      }))}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        selectedTab === "general" ? "sm-slide-tabs-from-left" : "",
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
