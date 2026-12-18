"use client";

import {
  EntityManagedDiscussionCopy,
  EntityManagedDiscussionPanel,
} from "@/components/page/shared/entity-managed-discussion-panel";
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
export function buildEntityDiscussionCopy(label: string): EntityManagedDiscussionCopy {
  return {
    fallbackUser: "StingyMouse User",
    communityTags: "Community tags",
    noTags: `No experience tags have been recorded for this ${label} yet.`,
    experienceFallback(index: number) {
      return `Experience ${index + 1}`;
    },
    loading: "Loading discussion…",
    noFeed: `No comments or written reviews have been posted for this ${label} yet.`,
    signInCard: `Sign in to post comments, save a review, and manage your personal tags on this ${label}.`,
    goToLogin: "Go to Login",
    composer: {
      title: "Your rating and experience",
      description: `Each account keeps one saved rating and one set of experience selections for this ${label}. You can still post new comments whenever you want.`,
      placeholder: "Add a comment, or include stars to update your saved review",
      helperUpdate: "This will update your saved rating, review, and experience selections.",
      helperComment:
        "Without stars, this will post a new comment. Experience selections are still saved to your profile.",
    },
    messages: {
      needInput:
        "Add a note, select a rating, or choose an experience tag before submitting.",
      contentTooLong:
        "Please shorten your note — comments are limited to 5,000 characters and reviews to 2,000.",
      reviewSaved: "Review saved.",
      commentPosted: "Comment posted.",
      submitFailed: "We couldn't submit your note.",
      signInToReact: "Sign in to react to comments and reviews.",
      reactionFailed: "We couldn't save your reaction.",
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
  const copy = buildEntityDiscussionCopy(label);

  function EntityDiscussionPanel({
    entityId,
    initialExperiences,
  }: EntityDiscussionPanelProps) {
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