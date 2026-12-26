"use client";

import {
  EntityDiscussionHeading,
  useLiveDiscussionCount,
} from "@/components/page/shared/entity-discussion-heading";

type ItemDiscussionHeadingProps = {
  entityId: string;
  initialDiscussionCount: number;
};

export function ItemDiscussionHeading({
  entityId,
  initialDiscussionCount,
}: ItemDiscussionHeadingProps) {
  const discussionCount =
    useLiveDiscussionCount(
      entityId,
      "item-discussion-count",
      initialDiscussionCount,
    ) ?? initialDiscussionCount;

  return (
    <EntityDiscussionHeading
      title="Discussion"
      count={discussionCount}
      variant="parens"
    />
  );
}
