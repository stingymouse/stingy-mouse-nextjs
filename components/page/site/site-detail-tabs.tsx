"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Tabs } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";
import type { SiteDetailView } from "./site-detail-page.helpers";

type SiteDetailTabsProps = {
  entityId: string;
  activeTab: SiteDetailView;
  initialDiscussionCount: number;
  children: ReactNode;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

const siteSections: { view: SiteDetailView; label: string }[] = [
  { view: "categories", label: "General" },
  { view: "analytics", label: "Analytics" },
  { view: "news", label: "Related News" },
  { view: "discussion", label: "Discussion" },
];

export function SiteDetailTabs({
  entityId,
  activeTab,
  initialDiscussionCount,
  children,
}: SiteDetailTabsProps) {
  const router = useRouter();
  const [liveCount, setLiveCount] = useState<{
    entityId: string;
    count: number;
  } | null>(null);
  const discussionCount =
    liveCount?.entityId === entityId ? liveCount.count : initialDiscussionCount;

  useEffect(() => {
    const handleDiscussionCount = (event: Event) => {
      const detail = (event as CustomEvent<DiscussionCountEventDetail>).detail;

      if (!detail || detail.entityId !== entityId) {
        return;
      }

      setLiveCount({ entityId: detail.entityId, count: detail.discussionCount });
    };

    window.addEventListener("site-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("site-discussion-count", handleDiscussionCount);
  }, [entityId]);

  return (
    <Tabs
      activeKey={activeTab}
      animated={{ inkBar: true, tabPane: true }}
      onChange={(nextTab) => {
        const basePath = `/site-detail/${encodeURIComponent(entityId)}`;
        startGlobalLoading();
        router.push(nextTab === "categories" ? basePath : `${basePath}/${nextTab}`, { scroll: false });
      }}
      items={siteSections.map(({ view, label }) => ({
        key: view,
        label: (
          <span className="max-[359px]:inline-block max-[359px]:max-w-14 max-[359px]:whitespace-normal max-[359px]:text-center">
            {view === "discussion" ? `${label} (${discussionCount})` : label}
          </span>
        ),
        children: view === activeTab ? children : undefined,
      }))}
      className={[
        "sm-slide-tabs min-w-0 [&_.ant-tabs-nav]:mb-6",
        activeTab === "categories" ? "sm-slide-tabs-from-left" : "",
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
