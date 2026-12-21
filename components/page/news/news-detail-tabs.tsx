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
            <span
              title={messages.page.tabs.discussion}
              aria-label={messages.page.tabs.discussion}
              className="inline-flex items-center gap-2"
            >
              <span>{messages.page.tabs.discussion}</span>
              <span
                aria-hidden="true"
                className="sm-numeral inline-flex min-w-[1.5rem] items-center justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]"
              >
                {discussionCount}
              </span>
            </span>
          ),
        },
        {
          key: "analytics",
          label: messages.page.tabs.analytics,
        },
      ]}
      className={[
        "[&_.ant-tabs-body-holder]:hidden",
        "[&_.ant-tabs-nav]:mb-0",
        "[&_.ant-tabs-nav::before]:border-[var(--sm-border)]",
        "[&_.ant-tabs-tab]:px-1 [&_.ant-tabs-tab]:pb-3.5 [&_.ant-tabs-tab]:pt-0",
        "[&_.ant-tabs-tab]:text-sm [&_.ant-tabs-tab]:font-semibold [&_.ant-tabs-tab]:text-[var(--sm-text-secondary)]",
        "[&_.ant-tabs-tab:hover_.ant-tabs-tab-btn]:text-[var(--sm-text)]",
        "[&_.ant-tabs-tab+.ant-tabs-tab]:ml-6",
        "[&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:text-[var(--sm-link)]",
        "[&_.ant-tabs-ink-bar]:h-0.5 [&_.ant-tabs-ink-bar]:bg-[var(--sm-primary)]",
      ].join(" ")}
    />
  );
}
