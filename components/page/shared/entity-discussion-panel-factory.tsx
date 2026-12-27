"use client";

import {
  EntityManagedDiscussionCopy,
  EntityManagedDiscussionPanel,
} from "@/components/page/shared/entity-managed-discussion-panel";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

export type EntityDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
};

/**
 * Builds the discussion copy for one entity kind. The brand/item/site panels
 * only ever differed by the entity noun, so a single templated builder keeps
 * them consistent (and DRY) instead of three copy-pasted objects.
 */
export function buildEntityDiscussionCopy(
  label: string,
  locale: SupportedLocale = "en",
): EntityManagedDiscussionCopy {
  const copy = getEntityDetailMessages(locale).discussionPanel;
  const localizedEntity =
    label in copy.entityLabels
      ? copy.entityLabels[label as keyof typeof copy.entityLabels]
      : label;

  return {
    fallbackUser: copy.fallbackUser,
    communityTags: copy.communityTags,
    noTags: formatMessage(copy.noTags, { entity: localizedEntity }),
    experienceFallback(index: number) {
      return formatMessage(copy.experienceFallback, { index: index + 1 });
    },
    loading: copy.loading,
    noFeed: formatMessage(copy.noFeed, { entity: localizedEntity }),
    signInCard: formatMessage(copy.signInCard, { entity: localizedEntity }),
    goToLogin: copy.goToLogin,
    composer: {
      title: copy.composerTitle,
      description: formatMessage(copy.composerDescription, {
        entity: localizedEntity,
      }),
      placeholder: copy.composerPlaceholder,
      helperUpdate: copy.composerHelperUpdate,
      helperComment: copy.composerHelperComment,
    },
    messages: {
      needInput: copy.needInput,
      contentTooLong: copy.contentTooLong,
      reviewSaved: copy.reviewSaved,
      commentPosted: copy.commentPosted,
      submitFailed: copy.submitFailed,
      signInToReact: copy.signInToReact,
      reactionFailed: copy.reactionFailed,
    },
  };
}

/**
 * Creates an entity discussion panel component bound to one entity kind.
 * Used by the brand/item/site discussion panel modules.
 */
export function buildEntityDiscussionPanel({
  label,
  countEventName,
}: {
  label: string;
  countEventName: string;
}) {
  function EntityDiscussionPanel({
    entityId,
    initialExperiences,
  }: EntityDiscussionPanelProps) {
    const locale = useLocaleOrDefault();
    const copy = buildEntityDiscussionCopy(label, locale);

    return (
      <EntityManagedDiscussionPanel
        entityId={entityId}
        initialExperiences={initialExperiences}
        copy={copy}
        countEventName={countEventName}
        countMode="comments"
      />
    );
  }

  return EntityDiscussionPanel;
}