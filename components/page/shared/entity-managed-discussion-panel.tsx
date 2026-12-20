"use client";

import { usePathname, useRouter } from "next/navigation";
import { buildLoginHref } from "@/lib/auth-redirect";
import React from "react";
import { App as AntdApp } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import {
  EntityDiscussionEntry,
  EntityDiscussionExperienceOption,
  EntityDiscussionSection,
} from "@/components/page/shared/entity-discussion-thread";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { EntityExperienceBundle } from "@/lib/stingy-mouse-api";

type CommentRecord = {
  pkey: string;
  content?: string | null;
  created_at?: string | null;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
  User?: {
    pkey?: string;
    name?: string | null;
    icon?: string | null;
    email?: string | null;
  } | null;
};

type ReviewRecord = {
  pkey: string;
  rating?: number;
  review?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
  User?: {
    pkey?: string;
    name?: string | null;
    icon?: string | null;
    email?: string | null;
  } | null;
};

type ListResponse<T> = {
  data?: T[];
  totalCount?: number;
};

type ReactionRecord = {
  pkey: string;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
};

export type EntityManagedDiscussionCopy = {
  fallbackUser: string;
  communityTags: string;
  noTags: string;
  experienceFallback: (index: number) => string;
  loading: string;
  noFeed: string;
  signInCard: string;
  goToLogin: string;
  composer: {
    title: string;
    description: string;
    placeholder: string;
    helperUpdate: string;
    helperComment: string;
  };
  messages: {
    needInput: string;
    contentTooLong: string;
    reviewSaved: string;
    commentPosted: string;
    submitFailed: string;
    signInToReact: string;
    reactionFailed: string;
  };
};

// Mirrors the backend UGC limits (stingy-mouse-backend #58/#67):
// comment content is capped at 5000 chars, rating reviews at 2000.
export const COMMENT_MAX_LENGTH = 5000;
export const REVIEW_MAX_LENGTH = 2000;

type EntityManagedDiscussionPanelProps = {
  entityId: string;
  initialExperiences: EntityExperienceBundle | null;
  copy: EntityManagedDiscussionCopy;
  countEventName?: string;
  loginHref?: string;
  countMode?: "discussion" | "comments" | "comments_excluding_reviews";
};

function ratingToStars(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return value / 2;
}

function normalizeExperienceName(value: string) {
  return value.trim().toLowerCase();
}

function getReactionMood(record: ReactionRecord) {
  if (record.liking) {
    return 1;
  }
  if (record.disliking) {
    return 2;
  }
  return 0;
}

function applyReaction<T extends ReactionRecord>(record: T, nextMood: 0 | 1 | 2): T {
  const currentMood = getReactionMood(record);
  let likes = record.likes ?? 0;
  let dislikes = record.dislikes ?? 0;

  if (currentMood === 1) {
    likes = Math.max(0, likes - 1);
  } else if (currentMood === 2) {
    dislikes = Math.max(0, dislikes - 1);
  }

  if (nextMood === 1) {
    likes += 1;
  } else if (nextMood === 2) {
    dislikes += 1;
  }

  return {
    ...record,
    likes,
    dislikes,
    liking: nextMood === 1,
    disliking: nextMood === 2,
  };
}

const INITIAL_FETCH_SIZE = 20;
const INITIAL_REVIEW_FETCH_SIZE = 12;

async function loadFullList<T>(path: string, body: Record<string, unknown>) {
  const initialResponse = await fetchBackendWithAuth<ListResponse<T>>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

  const initialItems = unwrapBackendData(initialResponse) ?? [];
  const totalCount = initialResponse?.totalCount ?? initialItems.length;

  if (totalCount <= initialItems.length) {
    return {
      items: initialItems,
      totalCount,
    };
  }

  const fullResponse = await fetchBackendWithAuth<ListResponse<T>>(path, {
    method: "POST",
    body: JSON.stringify({
      ...body,
      offset: 0,
      num: totalCount,
    }),
  });

  const fullItems = unwrapBackendData(fullResponse) ?? initialItems;
  return {
    items: fullItems,
    totalCount: fullResponse?.totalCount ?? totalCount,
  };
}

export function EntityManagedDiscussionPanel({
  entityId,
  initialExperiences,
  copy,
  countEventName,
  loginHref = "/login",
  countMode = "discussion",
}: EntityManagedDiscussionPanelProps) {
  const { message } = AntdApp.useApp();
  const auth = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const resolvedLoginHref =
    loginHref === "/login" ? buildLoginHref(pathname) : loginHref;

  const [experiences, setExperiences] = React.useState<EntityExperienceBundle | null>(
    initialExperiences,
  );
  const [comments, setComments] = React.useState<CommentRecord[]>([]);
  const [reviews, setReviews] = React.useState<ReviewRecord[]>([]);
  const [experienceOptions, setExperienceOptions] = React.useState<
    EntityDiscussionExperienceOption[]
  >([]);
  const [selectedExperienceNames, setSelectedExperienceNames] = React.useState<string[]>([]);
  const [draftText, setDraftText] = React.useState("");
  const [reviewStars, setReviewStars] = React.useState(0);
  const [savedReviewStars, setSavedReviewStars] = React.useState(0);
  const [ratingTouched, setRatingTouched] = React.useState(false);
  const [loadingExperiences, setLoadingExperiences] = React.useState(false);
  const [loadingComments, setLoadingComments] = React.useState(false);
  const [loadingReviews, setLoadingReviews] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [reactingIds, setReactingIds] = React.useState<Record<string, boolean>>({});
  const [commentTotalCount, setCommentTotalCount] = React.useState(0);
  const [reviewTotalCount, setReviewTotalCount] = React.useState(0);

  const commentsRequestSeqRef = React.useRef(0);
  const reviewsRequestSeqRef = React.useRef(0);
  const experiencesRequestSeqRef = React.useRef(0);

  const loadComments = React.useCallback(async () => {
    const requestId = ++commentsRequestSeqRef.current;
    setLoadingComments(true);

    try {
      const response = await loadFullList<CommentRecord>(
        `/comment/get/${encodeURIComponent(entityId)}`,
        {
        offset: 0,
        num: INITIAL_FETCH_SIZE,
        orderField: "created_at",
        orderBy: "desc",
        getTotalCount: true,
      });

      if (requestId !== commentsRequestSeqRef.current) {
        return;
      }

      setComments(response.items);
      setCommentTotalCount(response.totalCount);
    } catch (error) {
      if (requestId !== commentsRequestSeqRef.current) {
        return;
      }
      console.error(error);
    } finally {
      if (requestId === commentsRequestSeqRef.current) {
        setLoadingComments(false);
      }
    }
  }, [entityId]);

  const loadReviews = React.useCallback(async () => {
    const requestId = ++reviewsRequestSeqRef.current;
    setLoadingReviews(true);

    try {
      const [listResponse, myResponse] = await Promise.all([
        loadFullList<ReviewRecord>(
          `/rating/list-review/${encodeURIComponent(entityId)}`,
          {
            offset: 0,
            num: INITIAL_REVIEW_FETCH_SIZE,
            orderField: "updated_at",
            orderBy: "desc",
            getTotalCount: true,
          },
        ),
        auth.profile
          ? fetchBackendWithAuth<{ data?: ReviewRecord | null }>(
              `/rating/my/${encodeURIComponent(entityId)}`,
            )
          : Promise.resolve(null),
      ]);

      if (requestId !== reviewsRequestSeqRef.current) {
        return;
      }

      const nextMyReview = unwrapBackendData(myResponse) ?? null;
      const nextStars = ratingToStars(nextMyReview?.rating);
      setReviews(listResponse.items);
      setReviewTotalCount(listResponse.totalCount);
      setReviewStars(nextStars);
      setSavedReviewStars(nextStars);
      setRatingTouched(false);
    } catch (error) {
      if (requestId !== reviewsRequestSeqRef.current) {
        return;
      }
      console.error(error);
    } finally {
      if (requestId === reviewsRequestSeqRef.current) {
        setLoadingReviews(false);
      }
    }
  }, [auth.profile, entityId]);

  const loadExperienceOptions = React.useCallback(async () => {
    try {
      const response = await fetchBackendWithAuth<{
        data?: EntityDiscussionExperienceOption[];
      }>("/experience/all");
      setExperienceOptions(unwrapBackendData(response) ?? []);
    } catch {
      setExperienceOptions([]);
    }
  }, []);

  const loadExperiences = React.useCallback(async () => {
    const requestId = ++experiencesRequestSeqRef.current;

    if (!auth.profile || auth.loading) {
      setExperiences((current) =>
        current ? { all: current.all ?? [], self: null } : initialExperiences,
      );
      setSelectedExperienceNames([]);
      setLoadingExperiences(false);
      return;
    }

    setLoadingExperiences(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: EntityExperienceBundle }>(
        `/experience/eid/${encodeURIComponent(entityId)}`,
      );
      if (requestId !== experiencesRequestSeqRef.current) {
        return;
      }

      const nextExperiences = unwrapBackendData(response);

      if (!nextExperiences) {
        return;
      }

      setExperiences({
        all: Array.isArray(nextExperiences.all) ? nextExperiences.all : [],
        self: Array.isArray(nextExperiences.self) ? nextExperiences.self : [],
      });
      setSelectedExperienceNames(
        Array.isArray(nextExperiences.self)
          ? nextExperiences.self
              .map((entry) =>
                typeof entry.Experience === "object" &&
                entry.Experience &&
                "name" in entry.Experience &&
                typeof entry.Experience.name === "string"
                  ? entry.Experience.name.trim()
                  : null,
              )
              .filter((entry): entry is string => Boolean(entry))
          : [],
      );
    } catch (error) {
      if (requestId !== experiencesRequestSeqRef.current) {
        return;
      }
      console.error(error);
    } finally {
      if (requestId === experiencesRequestSeqRef.current) {
        setLoadingExperiences(false);
      }
    }
  }, [auth.loading, auth.profile, entityId, initialExperiences]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadComments();
    }, 0);

    return () => {
      commentsRequestSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [loadComments]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadReviews();
    }, 0);

    return () => {
      reviewsRequestSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [loadReviews]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadExperiences();
    }, 0);

    return () => {
      experiencesRequestSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [loadExperiences]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadExperienceOptions();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadExperienceOptions]);

  const topExperiences = experiences?.all ?? [];
  const selfExperiences = experiences ? experiences.self : null;
  const currentSelfExperienceNames = React.useMemo(
    () =>
      selfExperiences?.map((entry) =>
        typeof entry.Experience === "object" &&
        entry.Experience &&
        "name" in entry.Experience &&
        typeof entry.Experience.name === "string"
          ? entry.Experience.name.trim()
          : null,
      ).filter((entry): entry is string => Boolean(entry)) ?? [],
    [selfExperiences],
  );

  const resolveExperienceSelection = React.useCallback(
    (experienceNames: string[]) => {
      const normalizedSelected = experienceNames
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);

      const existingNames = new Map(
        experienceOptions
          .filter(
            (
              entry,
            ): entry is EntityDiscussionExperienceOption & { pkey: string; name: string } =>
              typeof entry.pkey === "string" &&
              typeof entry.name === "string" &&
              entry.name.trim().length > 0,
          )
          .map((entry) => [normalizeExperienceName(entry.name), entry]),
      );

      const existed = normalizedSelected
        .map((entry) => existingNames.get(normalizeExperienceName(entry))?.pkey ?? null)
        .filter((entry): entry is string => typeof entry === "string");
      const fresh = normalizedSelected.filter(
        (entry) => !existingNames.has(normalizeExperienceName(entry)),
      );
      const tagsChanged =
        normalizedSelected
          .map((entry) => normalizeExperienceName(entry))
          .sort((left, right) => left.localeCompare(right))
          .join("|") !==
        currentSelfExperienceNames
          .map((entry) => normalizeExperienceName(entry))
          .sort((left, right) => left.localeCompare(right))
          .join("|");

      return {
        existed,
        fresh,
        tagsChanged,
      };
    },
    [currentSelfExperienceNames, experienceOptions],
  );

  const saveExperienceSelection = React.useCallback(
    async (experienceNames: string[]) => {
      if (!auth.profile || loadingExperiences) {
        return false;
      }

      const { existed, fresh, tagsChanged } = resolveExperienceSelection(experienceNames);
      if (!tagsChanged) {
        return false;
      }

      const response = await fetchBackendWithAuth<{
        data?: EntityExperienceBundle & { app?: EntityDiscussionExperienceOption[] };
      }>(`/experience/set/${encodeURIComponent(entityId)}`, {
        method: "POST",
        body: JSON.stringify({
          experience: {
            existed,
            fresh,
          },
        }),
      });
      const payload = unwrapBackendData(response);

      if (payload) {
        setExperiences({
          all: Array.isArray(payload.all) ? payload.all : [],
          self: Array.isArray(payload.self) ? payload.self : [],
        });
        if ("app" in payload && Array.isArray(payload.app)) {
          setExperienceOptions(payload.app);
        }
      }

      return true;
    },
    [auth.profile, entityId, loadingExperiences, resolveExperienceSelection],
  );

  const saveRating = React.useCallback(
    async (nextRating: number, review?: string) => {
      if (nextRating <= 0) {
        return false;
      }

      const payload: Record<string, unknown> = {
        eid: entityId,
        rating: Math.round(nextRating * 2),
      };
      if (review !== undefined) {
        payload.review = review;
      }

      await fetchBackendWithAuth("/rating/rate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await loadReviews();
      return true;
    },
    [entityId, loadReviews],
  );

  const submitContribution = React.useCallback(async () => {
    const trimmed = draftText.trim();
    const { tagsChanged } = resolveExperienceSelection(selectedExperienceNames);
    const shouldSaveReview = reviewStars > 0 && (ratingTouched || savedReviewStars <= 0);

    if (!trimmed && !shouldSaveReview && !tagsChanged) {
      message.error(copy.messages.needInput);
      return;
    }

    // The backend rejects over-long content with a 400; catch it here so
    // users get actionable feedback instead of a generic failure toast.
    const contentLimit = shouldSaveReview
      ? REVIEW_MAX_LENGTH
      : COMMENT_MAX_LENGTH;
    if (trimmed.length > contentLimit) {
      message.error(copy.messages.contentTooLong);
      return;
    }

    setSubmitting(true);

    try {
      if (tagsChanged) {
        await saveExperienceSelection(selectedExperienceNames);
      }

      if (shouldSaveReview) {
        await saveRating(reviewStars, trimmed);
        message.success(copy.messages.reviewSaved);
      } else if (trimmed) {
        await fetchBackendWithAuth(
          `/comment/create/${encodeURIComponent(entityId)}`,
          {
          method: "POST",
          body: JSON.stringify({ content: trimmed }),
        });
        message.success(copy.messages.commentPosted);
        await loadComments();
        window.dispatchEvent(
          new CustomEvent("entity-auto-interest", { detail: { entityId } }),
        );
      }

      setDraftText("");
      if (auth.profile) {
        await loadExperiences();
      }
      React.startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      console.error(error);
      message.error(copy.messages.submitFailed);
    } finally {
      setSubmitting(false);
    }
  }, [
    auth.profile,
    copy.messages.commentPosted,
    copy.messages.contentTooLong,
    copy.messages.needInput,
    copy.messages.reviewSaved,
    copy.messages.submitFailed,
    draftText,
    entityId,
    loadComments,
    loadExperiences,
    message,
    ratingTouched,
    resolveExperienceSelection,
    reviewStars,
    router,
    savedReviewStars,
    saveExperienceSelection,
    saveRating,
    selectedExperienceNames,
  ]);

  const commitRating = React.useCallback(
    async (nextRating: number) => {
      if (submitting || nextRating <= 0) {
        return;
      }

      setSubmitting(true);

      try {
        await saveRating(nextRating);
        React.startTransition(() => {
          router.refresh();
        });
      } catch (error) {
        console.error(error);
        message.error(copy.messages.submitFailed);
      } finally {
        setSubmitting(false);
      }
    },
    [copy.messages.submitFailed, message, router, saveRating, submitting],
  );

  const commitExperiences = React.useCallback(
    async (experienceNames: string[]) => {
      if (submitting) {
        return;
      }

      setSubmitting(true);

      try {
        const didSave = await saveExperienceSelection(experienceNames);
        if (didSave) {
          React.startTransition(() => {
            router.refresh();
          });
        }
      } catch (error) {
        console.error(error);
        message.error(copy.messages.submitFailed);
      } finally {
        setSubmitting(false);
      }
    },
    [copy.messages.submitFailed, message, router, saveExperienceSelection, submitting],
  );

  const discussionFeed: EntityDiscussionEntry[] = [
    ...comments.map((entry) => ({
      kind: "comment" as const,
      id: `comment-${entry.pkey}`,
      pkey: entry.pkey,
      timestamp: entry.created_at ?? null,
      content: entry.content ?? "",
      likes: entry.likes,
      dislikes: entry.dislikes,
      liking: entry.liking,
      disliking: entry.disliking,
      user: entry.User,
    })),
    ...reviews
      .filter((entry) => typeof entry.review === "string" && entry.review.trim().length > 0)
      .map((entry) => ({
        kind: "review" as const,
        id: `review-${entry.pkey}`,
        pkey: entry.pkey,
        timestamp: entry.updated_at ?? entry.created_at ?? null,
        content: entry.review ?? "",
        likes: entry.likes,
        dislikes: entry.dislikes,
        liking: entry.liking,
        disliking: entry.disliking,
        user: entry.User,
      })),
  ].sort((left, right) => {
    const leftTime = left.timestamp ? new Date(left.timestamp).getTime() : 0;
    const rightTime = right.timestamp ? new Date(right.timestamp).getTime() : 0;
    return rightTime - leftTime;
  });

  React.useEffect(() => {
    if (!countEventName) {
      return;
    }

    window.dispatchEvent(
      new CustomEvent(countEventName, {
        detail: {
          entityId,
          discussionCount:
            countMode === "comments"
              ? commentTotalCount
              : countMode === "comments_excluding_reviews"
                ? Math.max(0, commentTotalCount - reviewTotalCount)
                : commentTotalCount + reviewTotalCount,
        },
      }),
    );
  }, [commentTotalCount, countEventName, countMode, entityId, reviewTotalCount]);

  const reactToActivity = React.useCallback(
    async (discussionEntry: EntityDiscussionEntry, requestedMood: 1 | 2) => {
      if (!auth.user) {
        message.info(copy.messages.signInToReact);
        return;
      }

      const nextMood = getReactionMood(discussionEntry) === requestedMood ? 0 : requestedMood;
      const previousComment =
        comments.find((entry) => entry.pkey === discussionEntry.pkey) ?? null;
      const previousReview =
        reviews.find((entry) => entry.pkey === discussionEntry.pkey) ?? null;

      setReactingIds((current) => ({ ...current, [discussionEntry.pkey]: true }));

      if (discussionEntry.kind === "comment") {
        setComments((current) =>
          current.map((comment) =>
            comment.pkey === discussionEntry.pkey ? applyReaction(comment, nextMood) : comment,
          ),
        );
      } else {
        setReviews((current) =>
          current.map((review) =>
            review.pkey === discussionEntry.pkey ? applyReaction(review, nextMood) : review,
          ),
        );
      }

      try {
        await fetchBackendWithAuth("/user-mood-activity/like", {
          method: "PUT",
          body: JSON.stringify({
            id: discussionEntry.pkey,
            mood: nextMood,
          }),
        });
      } catch (error) {
        console.error(error);
        if (discussionEntry.kind === "comment" && previousComment) {
          setComments((current) =>
            current.map((comment) =>
              comment.pkey === discussionEntry.pkey ? previousComment : comment,
            ),
          );
        } else if (previousReview) {
          setReviews((current) =>
            current.map((review) =>
              review.pkey === discussionEntry.pkey ? previousReview : review,
            ),
          );
        }
        message.error(copy.messages.reactionFailed);
      } finally {
        setReactingIds((current) => {
          const next = { ...current };
          delete next[discussionEntry.pkey];
          return next;
        });
      }
    },
    [auth.user, comments, copy.messages.reactionFailed, copy.messages.signInToReact, message, reviews],
  );

  return (
    <EntityDiscussionSection
      topExperiences={topExperiences}
      experienceFallback={copy.experienceFallback}
      discussionFeed={discussionFeed}
      loading={loadingComments || loadingReviews}
      loadingText={copy.loading}
      noTagsText={copy.noTags}
      noFeedText={copy.noFeed}
      fallbackUserText={copy.fallbackUser}
      communityTagsLabel={copy.communityTags}
      reactingIds={reactingIds}
      onReact={reactToActivity}
      signInPrompt={
        !auth.profile && !auth.loading
          ? {
              bodyText: copy.signInCard,
              href: resolvedLoginHref,
              ctaLabel: copy.goToLogin,
            }
          : null
      }
      composer={
        auth.profile
          ? {
              title: copy.composer.title,
              description: copy.composer.description,
              rating: reviewStars,
              onRatingChange: (value) => {
                setRatingTouched(true);
                setReviewStars(value);
              },
              onRatingCommit: (value) => void commitRating(value),
              selectedExperienceNames,
              onExperienceChange: setSelectedExperienceNames,
              onExperienceCommit: (values) => void commitExperiences(values),
              experienceOptions,
              textValue: draftText,
              onTextChange: setDraftText,
              textPlaceholder: copy.composer.placeholder,
              textMaxLength: COMMENT_MAX_LENGTH,
              helperText:
                reviewStars > 0 && (ratingTouched || savedReviewStars <= 0)
                  ? copy.composer.helperUpdate
                  : copy.composer.helperComment,
              submitting,
              onSubmit: () => void submitContribution(),
            }
          : null
      }
    />
  );
}
