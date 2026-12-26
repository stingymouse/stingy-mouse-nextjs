"use client";

import {
  EntityDiscussionHeading,
  useLiveDiscussionCount,
} from "@/components/page/shared/entity-discussion-heading";
import { EntityManagedDiscussionPanel } from "@/components/page/shared/entity-managed-discussion-panel";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import type { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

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
  const discussionCount =
    useLiveDiscussionCount(
      entityId,
      DISCUSSION_COUNT_EVENT,
      initialDiscussionCount,
    ) ?? initialDiscussionCount;

  return (
    <section className="space-y-5">
      <EntityDiscussionHeading
        title={messages.page.tabs.discussion}
        count={discussionCount}
      />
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
