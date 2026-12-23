"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tabs } from "antd";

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
    <Tabs
      activeKey={selectedTab}
      animated={{ inkBar: true, tabPane: true }}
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
        "sm-card min-w-0 p-5 sm:p-6 [&_.ant-tabs-nav]:mb-6",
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
