"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import {
  CompactTabLabel,
  EntityDetailSlideTabs,
} from "@/components/page/shared/entity-detail-slide-tabs";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";

import { buildBrandPath } from "./brand-detail-helpers";
import type { BrandPrimaryTab } from "./brand-detail-page.helpers";

const BRAND_TAB_VIEWS: readonly BrandPrimaryTab[] = [
  "general",
  "catalog",
  "analytics",
  "news",
];

type BrandDetailTabsProps = {
  entityId: string;
  activeTab: BrandPrimaryTab;
  catalogHref?: string;
  catalogPanel: ReactNode;
  analyticsPanel: ReactNode;
  newsPanel: ReactNode;
  children: ReactNode;
};

export function BrandDetailTabs({
  entityId,
  activeTab,
  catalogHref,
  catalogPanel,
  analyticsPanel,
  newsPanel,
  children,
}: BrandDetailTabsProps) {
  const locale = useLocaleOrDefault();
  const tabCopy = getEntityDetailMessages(locale).brandDetail.tabs;
  const brandSections: Array<{ view: BrandPrimaryTab; label: string }> =
    BRAND_TAB_VIEWS.map((view) => ({
      view,
      label: tabCopy[view],
    }));
  const pathname = usePathname()?.replace(/\/$/, "");
  const baseHref = buildBrandPath(entityId, "info");
  const resolvedCatalogHref = catalogHref ?? buildBrandPath(entityId, "catalog");
  const subpage = pathname?.startsWith(`${baseHref}/`)
    ? pathname.slice(baseHref.length + 1).split("/")[0]
    : undefined;
  const selectedTab: BrandPrimaryTab =
    subpage === "analytics" || subpage === "analystics"
      ? "analytics"
      : subpage === "news"
        ? "news"
        : subpage === "catalog" || subpage === "family"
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
    <EntityDetailSlideTabs
      activeKey={selectedTab}
      slideFromLeft={selectedTab === "general"}
      onChange={(nextTab) => {
        const section = brandSections.find(({ view }) => view === nextTab);
        if (!section) return;

        const href =
          section.view === "general"
            ? baseHref
            : section.view === "catalog"
              ? resolvedCatalogHref
              : buildBrandPath(entityId, section.view);
        window.history.pushState(null, "", `${href}${window.location.search}`);
      }}
      items={brandSections.map(({ view, label }) => ({
        key: view,
        label: <CompactTabLabel>{label}</CompactTabLabel>,
        children: panels[view],
      }))}
    />
  );
}
