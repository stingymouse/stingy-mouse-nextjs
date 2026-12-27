"use client";

import {
  EntityDiscussionHeading,
  useLiveDiscussionCount,
} from "@/components/page/shared/entity-discussion-heading";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

type ItemDiscussionHeadingProps = {
  entityId: string;
  initialDiscussionCount: number;
};

export function ItemDiscussionHeading({
  entityId,
  initialDiscussionCount,
}: ItemDiscussionHeadingProps) {
  const locale = useLocaleOrDefault();
  const discussionTitle = getCommonMessages(locale).ui.discussionHeading;
  const discussionCount =
    useLiveDiscussionCount(
      entityId,
      "item-discussion-count",
      initialDiscussionCount,
    ) ?? initialDiscussionCount;

  return (
    <EntityDiscussionHeading
      title={discussionTitle}
      count={discussionCount}
      variant="parens"
    />
  );
}
