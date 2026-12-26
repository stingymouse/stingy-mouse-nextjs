"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { EntityDetailSlideTabs } from "@/components/page/shared/entity-detail-slide-tabs";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import styles from "./news-detail-tabs.module.css";

type NewsDetailTabsProps = {
  entityId: string;
  activeTab: "description" | "analytics";
  analyticsPanel: ReactNode;
  headerAction: ReactNode;
  children: ReactNode;
  isPreview: boolean;
};

export function NewsDetailTabs({
  entityId,
  activeTab,
  analyticsPanel,
  headerAction,
  children,
  isPreview,
}: NewsDetailTabsProps) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
  const descriptionPath = `/news-detail/${encodeURIComponent(entityId)}`;
  const analyticsPath = `${descriptionPath}/analytics`;

  const isAnalyticsPath = pathname?.replace(/\/$/, "") === analyticsPath;
  const selectedTab = pathname ? (isAnalyticsPath ? "analytics" : "description") : activeTab;

  if (isPreview) {
    return children;
  }

  return (
    <EntityDetailSlideTabs
      activeKey={selectedTab}
      renderTabBar={headerAction ? (tabBarProps, DefaultTabBar) => (
        <div className={styles.header}>
          <DefaultTabBar {...tabBarProps} />
          <div className={styles.headerAction}>{headerAction}</div>
        </div>
      ) : undefined}
      onChange={(nextTab) => {
        const nextPath = nextTab === "analytics" ? analyticsPath : descriptionPath;
        window.history.pushState(null, "", `${nextPath}${window.location.search}`);
      }}
      items={[
        {
          key: "description",
          label: messages.page.meta.description,
          children,
        },
        {
          key: "analytics",
          label: messages.page.tabs.analytics,
          children: analyticsPanel,
        },
      ]}
      className={[
        styles.tabs,
        selectedTab === "description" ? styles.slideRight : "",
        "sm-card p-5 sm:p-6",
      ].join(" ")}
    />
  );
}
