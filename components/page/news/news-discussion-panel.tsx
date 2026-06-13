"use client";

import {
  EntityManagedDiscussionPanel,
} from "@/components/page/shared/entity-managed-discussion-panel";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

type NewsDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
};

export function NewsDiscussionPanel({
  entityId,
  initialExperiences,
}: NewsDiscussionPanelProps) {
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);

  return (
    <EntityManagedDiscussionPanel
      entityId={entityId}
      initialExperiences={initialExperiences}
      copy={messages.discussion}
      countEventName="news-discussion-count"
      countMode="comments_excluding_reviews"
    />
  );
}
