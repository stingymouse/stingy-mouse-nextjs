"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Tabs } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

type BrandDetailTabsProps = {
  entityId: string;
  activeTab: "family" | "discussion" | "analytics";
  familyHref: string;
  initialDiscussionCount: number;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

function buildBrandPath(
  entityId: string,
  view: "discussion" | "analytics",
) {
  const routeView = view === "analytics" ? "analytics" : view;
  return `/brand-detail/${encodeURIComponent(entityId)}/${routeView}`;
}

export function BrandDetailTabs({
  entityId,
  activeTab,
  familyHref,
  initialDiscussionCount,
}: BrandDetailTabsProps) {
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

    window.addEventListener("brand-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("brand-discussion-count", handleDiscussionCount);
  }, [entityId]);

  React.useEffect(() => {
    router.prefetch?.(familyHref);
    router.prefetch?.(buildBrandPath(entityId, "discussion"));
    router.prefetch?.(buildBrandPath(entityId, "analytics"));
  }, [entityId, familyHref, router]);

  return (
    <Tabs
      activeKey={activeTab}
      onChange={(nextTab) => {
        startGlobalLoading();
        if (nextTab === "family") {
          router.push(familyHref, { scroll: false });
          return;
        }

        const view = nextTab === "analytics" ? "analytics" : "discussion";
        router.push(buildBrandPath(entityId, view), { scroll: false });
      }}
      items={[
        {
          key: "family",
          label: "Product Families",
        },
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
      ]}
      className={[
        "[&_.ant-tabs-body-holder]:hidden",
        "[&_.ant-tabs-nav]:mb-0",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-0 [&_.ant-tabs-tab]:pb-4 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-base [&_.ant-tabs-tab]:font-medium [&_.ant-tabs-tab]:text-[#4a6d73]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:bg-[var(--sm-brand-500)]",
      ].join(" ")}
    />
  );
}
