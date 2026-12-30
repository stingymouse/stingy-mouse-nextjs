"use client";

import { useState, type ReactNode } from "react";
import { Tabs, type TabsProps } from "antd";

import { cn } from "@/lib/utils";
import styles from "./entity-detail-slide-tabs.module.css";

type EntityDetailSlideTabsProps = {
  activeKey: string;
  slideFromLeft?: boolean;
  items: NonNullable<TabsProps["items"]>;
  onChange: (nextKey: string) => void;
  renderTabBar?: TabsProps["renderTabBar"];
  headerAction?: ReactNode;
  className?: string;
};

export function EntityDetailSlideTabs({
  activeKey,
  slideFromLeft = false,
  items,
  onChange,
  renderTabBar,
  headerAction,
  className,
}: EntityDetailSlideTabsProps) {
  const [directionState, setDirectionState] = useState<{
    key: string;
    fromLeft: boolean;
  }>({ key: activeKey, fromLeft: slideFromLeft });

  const resolvedSlideFromLeft =
    directionState.key === activeKey ? directionState.fromLeft : slideFromLeft;

  const handleChange = (nextKey: string) => {
    const currentIndex = items.findIndex((item) => item.key === activeKey);
    const nextIndex = items.findIndex((item) => item.key === nextKey);
    if (currentIndex >= 0 && nextIndex >= 0 && currentIndex !== nextIndex) {
      setDirectionState({ key: nextKey, fromLeft: nextIndex < currentIndex });
    }
    onChange(nextKey);
  };

  const effectiveRenderTabBar: TabsProps["renderTabBar"] =
    renderTabBar ??
    (headerAction
      ? (tabBarProps, DefaultTabBar) => (
          <div className={styles.header}>
            <DefaultTabBar {...tabBarProps} />
            <div className={styles.headerAction}>{headerAction}</div>
          </div>
        )
      : undefined);

  return (
    <Tabs
      activeKey={activeKey}
      animated={{ inkBar: true, tabPane: true }}
      renderTabBar={effectiveRenderTabBar}
      onChange={handleChange}
      items={items}
      className={cn(
        "sm-slide-tabs min-w-0",
        !effectiveRenderTabBar && "[&_.ant-tabs-nav]:mb-6",
        resolvedSlideFromLeft && "sm-slide-tabs-from-left",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-0.5 sm:[&_.ant-tabs-tab]:px-1 [&_.ant-tabs-tab]:pb-3.5 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-[11px] min-[360px]:[&_.ant-tabs-tab]:text-xs sm:[&_.ant-tabs-tab]:text-sm [&_.ant-tabs-tab]:font-semibold [&_.ant-tabs-tab]:text-[var(--sm-text-secondary)]",
        "[&_.ant-tabs-tab:hover_.ant-tabs-tab-btn]:text-[var(--sm-text)]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-1 min-[360px]:[&_.ant-tabs-tab+.ant-tabs-tab]:ml-2 sm:[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:h-0.5 [&_.ant-tabs-ink-bar]:bg-[var(--sm-primary)]",
        className,
      )}
    />
  );
}

export function CompactTabLabel({
  children,
  maxWidthClass = "max-[359px]:max-w-14",
}: {
  children: ReactNode;
  maxWidthClass?: string;
}) {
  return (
    <span
      className={cn(
        "max-[359px]:inline-block max-[359px]:whitespace-normal max-[359px]:text-center",
        maxWidthClass,
      )}
    >
      {children}
    </span>
  );
}
