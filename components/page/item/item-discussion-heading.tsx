"use client";

import { useEffect, useState } from "react";

type ItemDiscussionHeadingProps = {
  entityId: string;
  initialDiscussionCount: number;
};

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

export function ItemDiscussionHeading({
  entityId,
  initialDiscussionCount,
}: ItemDiscussionHeadingProps) {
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

    window.addEventListener("item-discussion-count", handleDiscussionCount);
    return () => window.removeEventListener("item-discussion-count", handleDiscussionCount);
  }, [entityId]);

  return (
    <h2 className="border-b border-[var(--sm-border)] pb-4 text-base font-semibold text-[var(--sm-text)]">
      Discussion <span className="text-[var(--sm-text-secondary)]">({discussionCount})</span>
    </h2>
  );
}
