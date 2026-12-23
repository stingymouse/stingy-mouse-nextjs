"use client";

import { useEffect, useState } from "react";

import { EntityManagedDiscussionPanel } from "@/components/page/shared/entity-managed-discussion-panel";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

type NewsDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
  initialDiscussionCount: number;
};

const DISCUSSION_COUNT_EVENT = "news-discussion-count";

export function NewsDiscussionPanel({
  entityId,
  initialExperiences,
  initialDiscussionCount,
}: NewsDiscussionPanelProps) {
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
  const [liveCount, setLiveCount] = useState<{ entityId: string; discussionCount: number } | null>(null);
  const discussionCount = liveCount?.entityId === entityId
    ? liveCount.discussionCount
    : initialDiscussionCount;

  useEffect(() => {
    const handleDiscussionCount = (event: Event) => {
      const detail = (event as CustomEvent<{ entityId: string; discussionCount: number }>).detail;
      if (detail?.entityId === entityId) {
        setLiveCount(detail);
      }
    };

    window.addEventListener(DISCUSSION_COUNT_EVENT, handleDiscussionCount);
    return () => window.removeEventListener(DISCUSSION_COUNT_EVENT, handleDiscussionCount);
  }, [entityId]);

  return (
    <section className="space-y-5">
      <h2 className="flex items-center gap-2 border-b border-[var(--sm-border)] pb-3 text-base font-semibold text-[var(--sm-text)]">
        {messages.page.tabs.discussion}
        <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
          {discussionCount}
        </span>
      </h2>
      <EntityManagedDiscussionPanel
        entityId={entityId}
        initialExperiences={initialExperiences}
        copy={messages.discussion}
        countEventName={DISCUSSION_COUNT_EVENT}
        countMode="comments_excluding_reviews"
      />
    </section>
  );
}
