"use client";

import Link from "next/link";
import React from "react";

import { startGlobalLoading } from "@/lib/global-loading-events";
import type { SiteDetailView } from "./site-detail-page.helpers";

type SiteDetailTabsProps = {
  entityId: string;
  activeTab: SiteDetailView;
  initialDiscussionCount: number;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

const siteSections: { view: SiteDetailView; label: string }[] = [
  { view: "news", label: "Related News" },
  { view: "categories", label: "Categories" },
  { view: "analytics", label: "Analytics" },
  { view: "discussion", label: "Discussion" },
];

export function SiteDetailTabs({
  entityId,
  activeTab,
  initialDiscussionCount,
}: SiteDetailTabsProps) {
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

    window.addEventListener("site-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("site-discussion-count", handleDiscussionCount);
  }, [entityId]);

  return (
    <nav aria-label="Site detail sections" className="flex flex-wrap gap-1 sm:gap-2">
      {siteSections.map(({ view, label }) => (
        <Link
          key={view}
          href={`/site-detail/${encodeURIComponent(entityId)}/${view}`}
          prefetch={false}
          scroll={false}
          onNavigate={activeTab === view ? undefined : startGlobalLoading}
          aria-current={activeTab === view ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-[var(--sm-radius-md)] px-2.5 py-2 text-sm font-semibold tabular-nums text-[var(--sm-text-secondary)] transition-colors hover:bg-[var(--sm-surface-tint)] hover:text-[var(--sm-link)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-link)] aria-[current=page]:bg-[var(--sm-surface-tint)] aria-[current=page]:text-[var(--sm-link)] sm:px-3.5"
        >
          {view === "discussion" ? `${label} (${discussionCount})` : label}
        </Link>
      ))}
    </nav>
  );
}
