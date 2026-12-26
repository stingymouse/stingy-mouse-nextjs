"use client";

import { EntityDiscussionFrame } from "@/components/page/shared/entity-discussion-heading";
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
  return (
    <EntityDiscussionFrame
      entityId={entityId}
      eventName={discussionCountEvent}
      initialCount={initialDiscussionCount}
      scrollToDiscussion={scrollToDiscussion}
    >
      <SiteDiscussionFeed
        entityId={entityId}
        initialExperiences={initialExperiences}
      />
    </EntityDiscussionFrame>
  );
}
