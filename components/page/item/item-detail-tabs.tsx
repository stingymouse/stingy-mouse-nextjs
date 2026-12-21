"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Tabs } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

type ItemDetailTabsProps = {
  entityId: string;
  activeTab: "discussion" | "analytics" | "news" | "resources";
  initialDiscussionCount: number;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

function buildItemPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics" | "news" | "resources",
) {
  return view === "overview" || view === "discussion"
    ? `/item-detail/${encodeURIComponent(entityId)}`
    : `/item-detail/${encodeURIComponent(entityId)}/${view}`;
}

export function ItemDetailTabs({
  entityId,
  activeTab,
  initialDiscussionCount,
}: ItemDetailTabsProps) {
  const router = useRouter();
  const [liveCount, setLiveCount] = React.useState<{
    entityId: string;
    count: number;
  } | null>(null);
  const discussionCount =
    liveCount?.entityId === entityId ? liveCount.count : initialDiscussionCount;

  React.useEffect(() => {
    const handleDiscussionCount = (event: Event) => {
      const detail = (event as CustomEvent<DiscussionCountEventDetail>).detail;

      if (!detail || detail.entityId !== entityId) {
        return;
      }

      setLiveCount({ entityId: detail.entityId, count: detail.discussionCount });
    };

    window.addEventListener("item-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("item-discussion-count", handleDiscussionCount);
  }, [entityId]);

  React.useEffect(() => {
    router.prefetch?.(buildItemPath(entityId, "overview"));
    router.prefetch?.(buildItemPath(entityId, "analytics"));
    router.prefetch?.(buildItemPath(entityId, "news"));
    router.prefetch?.(buildItemPath(entityId, "resources"));
  }, [entityId, router]);

  return (
    <Tabs
      activeKey={activeTab}
      onChange={(nextTab) => {
        const view =
          nextTab === "analytics" ||
          nextTab === "news" ||
          nextTab === "resources"
            ? nextTab
            : "overview";
        startGlobalLoading();
        router.push(buildItemPath(entityId, view), { scroll: false });
      }}
      items={[
        {
          key: "discussion",
          label: (
            <span title="Discussion" aria-label="Discussion">
              Discussion
              <span aria-hidden="true"> ({discussionCount})</span>
            </span>
          ),
        },
        {
          key: "analytics",
          label: "Analytics",
        },
        {
          key: "news",
          label: "Related News",
        },
        {
          key: "resources",
          label: "Resources",
        },
      ]}
      className={[
        "[&_.ant-tabs-body-holder]:hidden",
        "[&_.ant-tabs-nav]:mb-0",
        "[&_.ant-tabs-nav::before]:border-[#d8f2f2]",
        "[&_.ant-tabs-tab]:px-0 [&_.ant-tabs-tab]:pb-4 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-base [&_.ant-tabs-tab]:font-medium [&_.ant-tabs-tab]:text-[#4a6d73]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:bg-[var(--sm-brand-500)]",
      ].join(" ")}
    />
  );
}
