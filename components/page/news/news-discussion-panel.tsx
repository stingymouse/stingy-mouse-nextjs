"use client";

import {
  EntityManagedDiscussionPanel,
} from "@/components/page/shared/entity-managed-discussion-panel";
import { newsDetailEn } from "@/i18n/en/news-detail";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

type NewsDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
};

export function NewsDiscussionPanel({
  entityId,
  initialExperiences,
}: NewsDiscussionPanelProps) {
  return (
    <EntityManagedDiscussionPanel
      entityId={entityId}
      initialExperiences={initialExperiences}
      copy={newsDetailEn.discussion}
      countEventName="news-discussion-count"
      countMode="comments_excluding_reviews"
    />
  );
}
