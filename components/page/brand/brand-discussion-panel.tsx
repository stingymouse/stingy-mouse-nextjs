"use client";

import {
  EntityManagedDiscussionCopy,
  EntityManagedDiscussionPanel,
} from "@/components/page/shared/entity-managed-discussion-panel";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

type BrandDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
};

const brandDiscussionCopy: EntityManagedDiscussionCopy = {
  fallbackUser: "StingyMouse User",
  communityTags: "Community tags",
  noTags: "No experience tags have been recorded for this brand yet.",
  experienceFallback(index: number) {
    return `Experience ${index + 1}`;
  },
  loading: "Loading discussion…",
  noFeed: "No comments or written reviews have been posted for this brand yet.",
  signInCard:
    "Sign in to post comments, save a review, and manage your personal tags on this brand.",
  goToLogin: "Go to Login",
  composer: {
    title: "Your rating and experience",
    description:
      "Each account keeps one saved rating and one set of experience selections for this brand. You can still post new comments whenever you want.",
    placeholder: "Add a comment, or include stars to update your saved review",
    helperUpdate:
      "This will update your saved rating, review, and experience selections.",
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

export function BrandDiscussionPanel({
  entityId,
  initialExperiences,
}: BrandDiscussionPanelProps) {
  return (
    <EntityManagedDiscussionPanel
      entityId={entityId}
      initialExperiences={initialExperiences}
      copy={brandDiscussionCopy}
      countEventName="brand-discussion-count"
      countMode="comments"
    />
  );
}
