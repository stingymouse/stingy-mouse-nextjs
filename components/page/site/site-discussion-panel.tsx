"use client";

import { useEffect, useRef, useState } from "react";

import {
  buildEntityDiscussionPanel,
  type EntityDiscussionPanelProps,
} from "@/components/page/shared/entity-discussion-panel-factory";

const discussionCountEvent = "site-discussion-count";
const SiteDiscussionFeed = buildEntityDiscussionPanel({
  label: "site",
  countEventName: discussionCountEvent,
});

export function SiteDiscussionPanel({
  entityId,
  initialExperiences,
  initialDiscussionCount,
  scrollToDiscussion = false,
}: EntityDiscussionPanelProps & {
  initialDiscussionCount?: number;
  scrollToDiscussion?: boolean;
}) {
  const discussionRef = useRef<HTMLDivElement>(null);
  const [liveCount, setLiveCount] = useState<{
    entityId: string;
    discussionCount: number;
  } | null>(null);
  const count =
    liveCount?.entityId === entityId
      ? liveCount.discussionCount
      : initialDiscussionCount;

  useEffect(() => {
    if (scrollToDiscussion) {
      discussionRef.current?.scrollIntoView({ block: "start" });
    }
  }, [entityId, scrollToDiscussion]);

  useEffect(() => {
    const onCountChange = (event: Event) => {
      const detail = (
        event as CustomEvent<{ entityId: string; discussionCount: number }>
      ).detail;
      if (detail?.entityId === entityId) {
        setLiveCount(detail);
      }
    };

    window.addEventListener(discussionCountEvent, onCountChange);
    return () => window.removeEventListener(discussionCountEvent, onCountChange);
  }, [entityId]);

  if (count === undefined) {
    return (
      <SiteDiscussionFeed
        entityId={entityId}
        initialExperiences={initialExperiences}
      />
    );
  }

  return (
    <div ref={discussionRef} className="scroll-mt-24 space-y-5">
      <h2 className="flex items-center gap-2 border-b border-[var(--sm-border)] pb-3 text-base font-semibold text-[var(--sm-text)]">
        Discussion{" "}
        <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
          {count}
        </span>
      </h2>
      <SiteDiscussionFeed
        entityId={entityId}
        initialExperiences={initialExperiences}
      />
    </div>
  );
}
