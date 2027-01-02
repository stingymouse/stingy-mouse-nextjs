"use client";

import { EntityDiscussionFrame } from "@/components/page/shared/entity-discussion-heading";
import {
  buildEntityDiscussionPanel,
  type EntityDiscussionPanelProps,
} from "@/components/page/shared/entity-discussion-panel-factory";

const discussionCountEvent = "program-discussion-count";
const ProgramDiscussionFeed = buildEntityDiscussionPanel({
  label: "program",
  countEventName: discussionCountEvent,
});

export function ProgramDiscussionPanel({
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
      <ProgramDiscussionFeed
        entityId={entityId}
        initialExperiences={initialExperiences}
      />
    </EntityDiscussionFrame>
  );
}
