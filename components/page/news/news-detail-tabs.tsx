"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Tabs } from "antd";

import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { startGlobalLoading } from "@/lib/global-loading-events";

type NewsDetailTabsProps = {
  entityId: string;
  activeTab: "discussion" | "analytics";
  initialDiscussionCount: number;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

function buildNewsPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics",
) {
  return view === "overview"
    ? `/news-detail/${encodeURIComponent(entityId)}`
    : `/news-detail/${encodeURIComponent(entityId)}/${view}`;
}

export function NewsDetailTabs({
  entityId,
  activeTab,
  initialDiscussionCount,
}: NewsDetailTabsProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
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

    window.addEventListener("news-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("news-discussion-count", handleDiscussionCount);
  }, [entityId]);

  React.useEffect(() => {
    router.prefetch?.(buildNewsPath(entityId, "overview"));
    router.prefetch?.(buildNewsPath(entityId, "analytics"));
  }, [entityId, router]);

  return (
    <Tabs
      activeKey={activeTab}
      onChange={(nextTab) => {
        const view = nextTab === "analytics" ? "analytics" : "overview";
        startGlobalLoading();
        router.push(buildNewsPath(entityId, view), { scroll: false });
      }}
      items={[
        {
          key: "discussion",
          label: (
            <span title={messages.page.tabs.discussion} aria-label={messages.page.tabs.discussion}>
              {messages.page.tabs.discussion}
              <span aria-hidden="true"> ({discussionCount})</span>
            </span>
          ),
        },
        {
          key: "analytics",
          label: messages.page.tabs.analytics,
        },
      ]}
      className={[
        "[&_.ant-tabs-content-holder]:hidden",
        "[&_.ant-tabs-nav]:mb-0",
        "[&_.ant-tabs-nav::before]:border-[#d8f2f2]",
        "[&_.ant-tabs-tab]:px-0 [&_.ant-tabs-tab]:pb-4 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-base [&_.ant-tabs-tab]:font-medium [&_.ant-tabs-tab]:text-[#4a6d73]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[#00a3a8]",
        "[&_.ant-tabs-ink-bar]:bg-[#00a3a8]",
      ].join(" ")}
    />
  );
}
