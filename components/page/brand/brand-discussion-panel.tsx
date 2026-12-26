"use client";

import { EntityDiscussionFrame } from "@/components/page/shared/entity-discussion-heading";
import {
  buildEntityDiscussionPanel,
  type EntityDiscussionPanelProps,
} from "@/components/page/shared/entity-discussion-panel-factory";

const discussionCountEvent = "brand-discussion-count";
const BrandDiscussionFeed = buildEntityDiscussionPanel({
  label: "brand",
  countEventName: discussionCountEvent,
});

export function BrandDiscussionPanel({
  entityId,
  initialExperiences,
  initialDiscussionCount,
  scrollToDiscussion = false,
}: EntityDiscussionPanelProps & {
  initialDiscussionCount: number;
  scrollToDiscussion?: boolean;
}) {
  return (
    <EntityDiscussionFrame
      entityId={entityId}
      eventName={discussionCountEvent}
      initialCount={initialDiscussionCount}
      scrollToDiscussion={scrollToDiscussion}
    >
      <BrandDiscussionFeed
        entityId={entityId}
        initialExperiences={initialExperiences}
      />
    </EntityDiscussionFrame>
  );
}
