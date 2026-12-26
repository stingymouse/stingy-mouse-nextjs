"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { App as AntdApp } from "antd";

import {
  applyEmojiReaction,
  resolveEntryReactions,
} from "@/components/page/shared/discussion-reactions";
import {
  EntityDiscussionSection,
  type ComposerMode,
  type DiscussionFilterMode,
  type DiscussionSortMode,
  type EntityDiscussionEntry,
  type EntityDiscussionUser,
} from "@/components/page/shared/entity-discussion-thread";
import type {
  FeelingSuggestion,
  FeelingTag,
} from "@/components/page/shared/entity-feeling-bar";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { buildLoginHref } from "@/lib/auth-redirect";
import { asRecord } from "@/lib/entity-management";
import type { EntityExperienceBundle, EntityRecord } from "@/lib/stingy-mouse-api";

type DiscussionSummary = {
  averageRating: number | null;
  ratingCount: number;
  commentCount: number;
  rootCommentCount: number;
  reviewCount: number;
};

type MyRatingPayload = {
  pkey?: string;
  rating?: number;
  review?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

type DiscussionBundlePayload = {
  summary: DiscussionSummary;
  my: {
    rating: MyRatingPayload | null;
    experiences: string[];
  };
  experiences: {
    tags: FeelingTag[];
    suggestions: FeelingSuggestion[];
  };
  entries: EntityDiscussionEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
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

const PAGE_SIZE = 10;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function normalizeTag(value: string) {
  return value.trim().toLowerCase();
}

function readInitialExperienceCount(entry: EntityRecord): number {
  const countValue = entry._count;
  if (typeof countValue === "number") return countValue;
  if (
    typeof countValue === "object" &&
    countValue &&
    "experience_id" in countValue
  ) {
    const nested = (countValue as { experience_id?: unknown }).experience_id;
    return typeof nested === "number" ? nested : Number(nested) || 0;
  }
  return 0;
}

function deriveInitialTags(
  initialExperiences: EntityExperienceBundle | null,
  experienceFallback: (index: number) => string,
): FeelingTag[] {
  const all = initialExperiences?.all ?? [];
  const selfSet = new Set(
    (initialExperiences?.self ?? [])
      .map((entry) =>
        typeof entry.Experience === "object" &&
        entry.Experience &&
        "name" in entry.Experience &&
        typeof entry.Experience.name === "string"
          ? normalizeTag(entry.Experience.name)
          : null,
      )
      .filter((name): name is string => Boolean(name)),
  );

  return all.map((entry, index) => {
    const name =
      typeof entry.name === "string" && entry.name.trim()
        ? entry.name.trim()
        : experienceFallback(index);
    const pkey =
      typeof entry.experience_id === "string"
        ? entry.experience_id
        : typeof entry.pkey === "string"
          ? entry.pkey
          : `${name}-${index}`;
    return {
      pkey,
      name,
      count: readInitialExperienceCount(entry),
      mine: selfSet.has(normalizeTag(name)),
    };
  });
}

function isModeratorOrAdmin(profile: Record<string, unknown> | null): boolean {
  const permission = asRecord(profile?.Permission);
  const type =
    typeof permission?.type === "string" ? permission.type.toLowerCase() : "";
  return type === "admin" || type === "moderator";
}

function extractCurrentUser(
  profile: Record<string, unknown> | null,
): EntityDiscussionUser | null {
  if (!profile) return null;
  return {
    pkey: typeof profile.pkey === "string" ? profile.pkey : null,
    name: typeof profile.name === "string" ? profile.name : null,
    email: typeof profile.email === "string" ? profile.email : null,
    icon: typeof profile.icon === "string" ? profile.icon : null,
  };
}

function mapBundleTagsFromSetResponse(
  payload: {
    all?: EntityRecord[];
    self?: EntityRecord[];
    app?: Array<{ pkey?: string; name?: string | null }>;
  },
  experienceFallback: (index: number) => string,
) {
  const selfNames = Array.isArray(payload.self)
    ? payload.self
        .map((entry) =>
          typeof entry.Experience === "object" &&
          entry.Experience &&
          "name" in entry.Experience &&
          typeof entry.Experience.name === "string"
            ? entry.Experience.name.trim()
            : null,
        )
        .filter((name): name is string => Boolean(name))
    : [];
  const selfSet = new Set(selfNames.map(normalizeTag));

  const tags: FeelingTag[] = (Array.isArray(payload.all) ? payload.all : []).map(
    (entry, index) => {
      const name =
        typeof entry.name === "string" && entry.name.trim()
          ? entry.name.trim()
          : experienceFallback(index);
      const pkey =
        typeof entry.experience_id === "string"
          ? entry.experience_id
          : typeof entry.pkey === "string"
            ? entry.pkey
            : `${name}-${index}`;
      return {
        pkey,
        name,
        count: readInitialExperienceCount(entry),
        mine: selfSet.has(normalizeTag(name)),
      };
    },
  );

  const suggestions: FeelingSuggestion[] | null = Array.isArray(payload.app)
    ? payload.app
        .filter(
          (entry): entry is { pkey?: string; name: string } =>
            typeof entry.name === "string" && entry.name.trim().length > 0,
        )
        .map((entry) => ({
          pkey: entry.pkey,
          name: entry.name.trim(),
        }))
    : null;

  return { tags, selfNames, suggestions };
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
  const { locale } = useLocale();
  const ui = getEntityDetailMessages(locale).discussionUi;
  const pathname = usePathname();
  const router = useRouter();
  const resolvedLoginHref =
    loginHref === "/login" ? buildLoginHref(pathname) : loginHref;

  const profileRecord = asRecord(auth.profile);
  const currentUser = React.useMemo(
    () => extractCurrentUser(profileRecord),
    [profileRecord],
  );
  const currentUserId = currentUser?.pkey ?? null;
  const canModerate = isModeratorOrAdmin(profileRecord);
  const isSignedIn = Boolean(auth.profile && auth.user);

  const [filter, setFilter] = React.useState<DiscussionFilterMode>("all");
  const [sort, setSort] = React.useState<DiscussionSortMode>("newest");
  const [page, setPage] = React.useState(1);

  const [summary, setSummary] = React.useState<DiscussionSummary>({
    averageRating: null,
    ratingCount: 0,
    commentCount: 0,
    rootCommentCount: 0,
    reviewCount: 0,
  });
  const [tags, setTags] = React.useState<FeelingTag[]>(() =>
    deriveInitialTags(initialExperiences, copy.experienceFallback),
  );
  const [suggestions, setSuggestions] = React.useState<FeelingSuggestion[]>([]);
  const [entries, setEntries] = React.useState<EntityDiscussionEntry[]>([]);
  const [total, setTotal] = React.useState(0);

  const [composerMode, setComposerMode] = React.useState<ComposerMode>("comment");
  const [commentDraft, setCommentDraft] = React.useState("");
  const [reviewDraft, setReviewDraft] = React.useState("");
  const reviewDraftSeededRef = React.useRef(false);
  const [myStars, setMyStars] = React.useState(0);

  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [ratingSaving, setRatingSaving] = React.useState(false);
  const [ratingSavedFlash, setRatingSavedFlash] = React.useState(false);
  const [tagsSaving, setTagsSaving] = React.useState(false);
  const [reactingIds, setReactingIds] = React.useState<Record<string, boolean>>({});

  const requestSeqRef = React.useRef(0);
  const ratingFlashTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (ratingFlashTimerRef.current !== null) {
        window.clearTimeout(ratingFlashTimerRef.current);
      }
    };
  }, []);

  const loadDiscussion = React.useCallback(
    async (opts?: {
      nextSort?: DiscussionSortMode;
      nextFilter?: DiscussionFilterMode;
      nextPage?: number;
      silent?: boolean;
    }) => {
      const requestId = ++requestSeqRef.current;
      const activeSort = opts?.nextSort ?? sort;
      const activeFilter = opts?.nextFilter ?? filter;
      const activePage = opts?.nextPage ?? page;

      if (!opts?.silent) {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams({
          sort: activeSort,
          filter: activeFilter,
          page: String(activePage),
          limit: String(PAGE_SIZE),
        });
        const response = await fetchBackendWithAuth<{
          data?: DiscussionBundlePayload | null;
        }>(`/social/discussion/${encodeURIComponent(entityId)}?${params.toString()}`);

        if (requestId !== requestSeqRef.current) {
          return;
        }

        const bundle = unwrapBackendData(response);
        if (!bundle) {
          setEntries([]);
          setTotal(0);
          return;
        }

        setSummary(bundle.summary);
        setTags(bundle.experiences.tags);
        setSuggestions(bundle.experiences.suggestions);
        setEntries(bundle.entries);
        setTotal(bundle.pagination.total);
        setPage(bundle.pagination.page);

        const nextMyStars = ratingToStars(bundle.my.rating?.rating);
        setMyStars(nextMyStars);
        if (
          !reviewDraftSeededRef.current &&
          typeof bundle.my.rating?.review === "string"
        ) {
          setReviewDraft(bundle.my.rating.review);
          reviewDraftSeededRef.current = true;
        }
      } catch (error) {
        if (requestId !== requestSeqRef.current) {
          return;
        }
        console.error(error);
      } finally {
        if (requestId === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [entityId, filter, page, sort],
  );

  const contextKey = `${entityId}:${auth.user?.uid ?? "anon"}`;
  const [trackedContextKey, setTrackedContextKey] = React.useState(contextKey);
  if (trackedContextKey !== contextKey) {
    setTrackedContextKey(contextKey);
    setReviewDraft("");
    setCommentDraft("");
    setPage(1);
  }

  React.useEffect(() => {
    reviewDraftSeededRef.current = false;
  }, [contextKey]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDiscussion();
    }, 0);

    return () => {
      requestSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [loadDiscussion, auth.profile]);

  React.useEffect(() => {
    if (!countEventName) {
      return;
    }

    const discussionCount =
      countMode === "comments"
        ? summary.commentCount
        : countMode === "comments_excluding_reviews"
          ? Math.max(0, summary.commentCount - summary.reviewCount)
          : summary.commentCount + summary.reviewCount;

    window.dispatchEvent(
      new CustomEvent(countEventName, {
        detail: {
          entityId,
          discussionCount,
        },
      }),
    );
  }, [
    countEventName,
    countMode,
    entityId,
    summary.commentCount,
    summary.reviewCount,
  ]);

  const flashRatingSaved = React.useCallback(() => {
    setRatingSavedFlash(true);
    if (ratingFlashTimerRef.current !== null) {
      window.clearTimeout(ratingFlashTimerRef.current);
    }
    ratingFlashTimerRef.current = window.setTimeout(() => {
      setRatingSavedFlash(false);
    }, 2400);
  }, []);

  const handleRate = React.useCallback(
    async (nextStars: number) => {
      if (!auth.profile || nextStars <= 0 || ratingSaving) {
        return;
      }

      const previousStars = myStars;
      setMyStars(nextStars);
      setRatingSaving(true);

      try {
        await fetchBackendWithAuth("/rating/rate", {
          method: "POST",
          body: JSON.stringify({
            eid: entityId,
            rating: Math.round(nextStars * 2),
          }),
        });
        flashRatingSaved();
        await loadDiscussion({ silent: true });
        React.startTransition(() => {
          router.refresh();
        });
      } catch (error) {
        console.error(error);
        setMyStars(previousStars);
        message.error(copy.messages.submitFailed);
      } finally {
        setRatingSaving(false);
      }
    },
    [
      auth.profile,
      copy.messages.submitFailed,
      entityId,
      flashRatingSaved,
      loadDiscussion,
      message,
      myStars,
      ratingSaving,
      router,
    ],
  );

  const persistSelectedTags = React.useCallback(
    async (nextSelectedNames: string[], rollbackTags: FeelingTag[]) => {
      const normalizedNames = [
        ...new Set(
          nextSelectedNames
            .map((name) => name.trim())
            .filter((name) => name.length > 0),
        ),
      ];

      const knownByLower = new Map<string, string>();
      for (const tag of tags) {
        if (tag.pkey && UUID_PATTERN.test(tag.pkey) && tag.name.trim()) {
          knownByLower.set(normalizeTag(tag.name), tag.pkey);
        }
      }
      for (const suggestion of suggestions) {
        if (
          suggestion.pkey &&
          UUID_PATTERN.test(suggestion.pkey) &&
          suggestion.name.trim()
        ) {
          knownByLower.set(normalizeTag(suggestion.name), suggestion.pkey);
        }
      }

      const existed: string[] = [];
      const fresh: string[] = [];

      for (const name of normalizedNames) {
        const matchedPkey = knownByLower.get(normalizeTag(name));
        if (matchedPkey) {
          existed.push(matchedPkey);
        } else {
          fresh.push(name);
        }
      }

      setTagsSaving(true);
      try {
        const response = await fetchBackendWithAuth<{
          data?: {
            all?: EntityRecord[];
            self?: EntityRecord[];
            app?: Array<{ pkey?: string; name?: string | null }>;
          };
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
          const mapped = mapBundleTagsFromSetResponse(
            payload,
            copy.experienceFallback,
          );
          setTags(mapped.tags);
          if (mapped.suggestions) {
            setSuggestions(mapped.suggestions);
          }
        }
        React.startTransition(() => {
          router.refresh();
        });
      } catch (error) {
        console.error(error);
        setTags(rollbackTags);
        message.error(copy.messages.submitFailed);
      } finally {
        setTagsSaving(false);
      }
    },
    [
      copy.experienceFallback,
      copy.messages.submitFailed,
      entityId,
      message,
      router,
      suggestions,
      tags,
    ],
  );

  const handleToggleTag = React.useCallback(
    async (tagName: string) => {
      if (!auth.user || !auth.profile) {
        message.info(ui.signInToTag);
        return;
      }

      const targetKey = normalizeTag(tagName);
      const currentMine = tags.filter((tag) => tag.mine).map((tag) => tag.name);
      const alreadyMine = currentMine.some(
        (name) => normalizeTag(name) === targetKey,
      );

      const nextSelected = alreadyMine
        ? currentMine.filter((name) => normalizeTag(name) !== targetKey)
        : [...currentMine, tagName.trim()];

      const previousTags = tags;
      setTags((current) => {
        const existingIndex = current.findIndex(
          (tag) => normalizeTag(tag.name) === targetKey,
        );
        if (existingIndex >= 0) {
          return current
            .map((tag, idx) =>
              idx === existingIndex
                ? {
                    ...tag,
                    mine: !alreadyMine,
                    count: Math.max(0, tag.count + (alreadyMine ? -1 : 1)),
                  }
                : tag,
            )
            .filter((tag) => tag.count > 0 || tag.mine);
        }
        return [
          ...current,
          { pkey: `temp-${targetKey}`, name: tagName.trim(), count: 1, mine: true },
        ];
      });

      await persistSelectedTags(nextSelected, previousTags);
    },
    [auth.profile, auth.user, message, persistSelectedTags, tags, ui.signInToTag],
  );

  const handleAddTag = React.useCallback(
    async (tagName: string) => {
      if (!auth.user || !auth.profile) {
        message.info(ui.signInToTag);
        return;
      }
      const trimmed = tagName.trim();
      if (!trimmed) return;

      const targetKey = normalizeTag(trimmed);
      const currentMine = tags.filter((tag) => tag.mine).map((tag) => tag.name);
      if (currentMine.some((name) => normalizeTag(name) === targetKey)) {
        return;
      }

      const previousTags = tags;
      setTags((current) => {
        const existingIndex = current.findIndex(
          (tag) => normalizeTag(tag.name) === targetKey,
        );
        if (existingIndex >= 0) {
          return current.map((tag, idx) =>
            idx === existingIndex
              ? { ...tag, mine: true, count: tag.count + 1 }
              : tag,
          );
        }
        return [
          ...current,
          { pkey: `temp-${targetKey}`, name: trimmed, count: 1, mine: true },
        ];
      });

      await persistSelectedTags([...currentMine, trimmed], previousTags);
    },
    [auth.profile, auth.user, message, persistSelectedTags, tags, ui.signInToTag],
  );

  const handleSubmitComposer = React.useCallback(async () => {
    const activeDraft = composerMode === "review" ? reviewDraft : commentDraft;
    const trimmed = activeDraft.trim();

    if (composerMode === "review") {
      if (myStars <= 0) {
        message.error(ui.reviewNeedsRating);
        return;
      }
      if (trimmed.length > REVIEW_MAX_LENGTH) {
        message.error(copy.messages.contentTooLong);
        return;
      }
    } else {
      if (!trimmed) {
        message.error(copy.messages.needInput);
        return;
      }
      if (trimmed.length > COMMENT_MAX_LENGTH) {
        message.error(copy.messages.contentTooLong);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (composerMode === "review") {
        await fetchBackendWithAuth("/rating/rate", {
          method: "POST",
          body: JSON.stringify({
            eid: entityId,
            rating: Math.round(myStars * 2),
            review: trimmed,
          }),
        });
        message.success(copy.messages.reviewSaved);
        setReviewDraft(trimmed);
      } else {
        await fetchBackendWithAuth(
          `/comment/create/${encodeURIComponent(entityId)}`,
          {
            method: "POST",
            body: JSON.stringify({ content: trimmed }),
          },
        );
        message.success(copy.messages.commentPosted);
        setCommentDraft("");
      }

      setPage(1);
      await loadDiscussion({ nextPage: 1, silent: true });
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
    commentDraft,
    composerMode,
    copy.messages.commentPosted,
    copy.messages.contentTooLong,
    copy.messages.needInput,
    copy.messages.reviewSaved,
    copy.messages.submitFailed,
    entityId,
    loadDiscussion,
    message,
    myStars,
    reviewDraft,
    router,
    ui.reviewNeedsRating,
  ]);

  const handleReply = React.useCallback(
    async (parentCommentPkey: string, content: string): Promise<boolean> => {
      if (!auth.user || !auth.profile) {
        message.info(copy.messages.signInToReact);
        return false;
      }
      const trimmed = content.trim();
      if (!trimmed) {
        message.error(copy.messages.needInput);
        return false;
      }
      if (trimmed.length > COMMENT_MAX_LENGTH) {
        message.error(copy.messages.contentTooLong);
        return false;
      }

      try {
        await fetchBackendWithAuth(
          `/comment/create/${encodeURIComponent(entityId)}`,
          {
            method: "POST",
            body: JSON.stringify({
              content: trimmed,
              replyto: parentCommentPkey,
            }),
          },
        );
        message.success(ui.replyPosted);
        await loadDiscussion({ silent: true });
        React.startTransition(() => {
          router.refresh();
        });
        return true;
      } catch (error) {
        console.error(error);
        message.error(copy.messages.submitFailed);
        return false;
      }
    },
    [
      auth.profile,
      auth.user,
      copy.messages.contentTooLong,
      copy.messages.needInput,
      copy.messages.signInToReact,
      copy.messages.submitFailed,
      entityId,
      loadDiscussion,
      message,
      router,
      ui.replyPosted,
    ],
  );

  const handleEditComment = React.useCallback(
    async (commentPkey: string, content: string): Promise<boolean> => {
      const trimmed = content.trim();
      if (!trimmed) {
        message.error(copy.messages.needInput);
        return false;
      }
      if (trimmed.length > COMMENT_MAX_LENGTH) {
        message.error(copy.messages.contentTooLong);
        return false;
      }

      try {
        await fetchBackendWithAuth(`/comment/${encodeURIComponent(commentPkey)}`, {
          method: "PATCH",
          body: JSON.stringify({ content: trimmed }),
        });
        message.success(ui.commentUpdated);
        await loadDiscussion({ silent: true });
        return true;
      } catch (error) {
        console.error(error);
        message.error(ui.updateFailed);
        return false;
      }
    },
    [
      copy.messages.contentTooLong,
      copy.messages.needInput,
      loadDiscussion,
      message,
      ui.commentUpdated,
      ui.updateFailed,
    ],
  );

  const handleDeleteComment = React.useCallback(
    async (commentPkey: string): Promise<boolean> => {
      try {
        await fetchBackendWithAuth(`/comment/${encodeURIComponent(commentPkey)}`, {
          method: "DELETE",
        });
        message.success(ui.commentDeleted);
        await loadDiscussion({ silent: true });
        React.startTransition(() => {
          router.refresh();
        });
        return true;
      } catch (error) {
        console.error(error);
        message.error(ui.deleteFailed);
        return false;
      }
    },
    [loadDiscussion, message, router, ui.commentDeleted, ui.deleteFailed],
  );

  const handleReact = React.useCallback(
    async (
      target: { pkey: string; kind: "comment" | "review"; parentPkey?: string },
      emoji: string,
    ) => {
      if (!auth.user) {
        message.info(copy.messages.signInToReact);
        return;
      }

      const previousEntries = entries;
      setReactingIds((current) => ({ ...current, [target.pkey]: true }));

      setEntries((current) =>
        current.map((entry) => {
          if (entry.pkey === target.pkey) {
            return {
              ...entry,
              reactions: applyEmojiReaction(resolveEntryReactions(entry), emoji),
            };
          }
          if (entry.replies && entry.replies.some((r) => r.pkey === target.pkey)) {
            return {
              ...entry,
              replies: entry.replies.map((reply) =>
                reply.pkey === target.pkey
                  ? {
                      ...reply,
                      reactions: applyEmojiReaction(
                        resolveEntryReactions(reply),
                        emoji,
                      ),
                    }
                  : reply,
              ),
            };
          }
          return entry;
        }),
      );

      try {
        await fetchBackendWithAuth("/user-mood-activity/emoji", {
          method: "PUT",
          body: JSON.stringify({
            id: target.pkey,
            emoji,
          }),
        });
      } catch (error) {
        console.error(error);
        setEntries(previousEntries);
        message.error(copy.messages.reactionFailed);
      } finally {
        setReactingIds((current) => {
          const next = { ...current };
          delete next[target.pkey];
          return next;
        });
      }
    },
    [
      auth.user,
      copy.messages.reactionFailed,
      copy.messages.signInToReact,
      entries,
      message,
    ],
  );

  const handleFilterChange = React.useCallback((nextFilter: DiscussionFilterMode) => {
    setFilter(nextFilter);
    setPage(1);
  }, []);

  const handleSortChange = React.useCallback((nextSort: DiscussionSortMode) => {
    setSort(nextSort);
    setPage(1);
  }, []);

  const activeDraft = composerMode === "review" ? reviewDraft : commentDraft;
  const setActiveDraft = composerMode === "review" ? setReviewDraft : setCommentDraft;

  return (
    <EntityDiscussionSection
      feelingBar={{
        averageRating: summary.averageRating,
        ratingCount: summary.ratingCount,
        myStars,
        ratingSaving,
        ratingSavedFlash,
        tags,
        suggestions,
        tagsSaving,
        communityTagsLabel: copy.communityTags,
        noTagsText: copy.noTags,
        isSignedIn,
        loginHref: resolvedLoginHref,
        onRate: handleRate,
        onToggleTag: handleToggleTag,
        onAddTag: handleAddTag,
      }}
      composer={
        isSignedIn
          ? {
              currentUser,
              fallbackUserText: copy.fallbackUser,
              mode: composerMode,
              onModeChange: setComposerMode,
              rating: myStars,
              onRatingChange: setMyStars,
              textValue: activeDraft,
              onTextChange: setActiveDraft,
              commentMaxLength: COMMENT_MAX_LENGTH,
              reviewMaxLength: REVIEW_MAX_LENGTH,
              submitting,
              onSubmit: handleSubmitComposer,
            }
          : null
      }
      signInPrompt={
        !isSignedIn && !auth.loading
          ? {
              bodyText: copy.signInCard,
              href: resolvedLoginHref,
              ctaLabel: copy.goToLogin,
            }
          : null
      }
      discussionFeed={entries}
      loading={loading}
      loadingText={copy.loading}
      noFeedText={copy.noFeed}
      fallbackUserText={copy.fallbackUser}
      currentUserId={currentUserId}
      canModerate={canModerate}
      filter={filter}
      onFilterChange={handleFilterChange}
      sort={sort}
      onSortChange={handleSortChange}
      counts={{
        all: summary.rootCommentCount + summary.reviewCount,
        reviews: summary.reviewCount,
        comments: summary.rootCommentCount,
      }}
      page={page}
      pageSize={PAGE_SIZE}
      total={total}
      onPageChange={setPage}
      reactingIds={reactingIds}
      onReact={handleReact}
      onReply={isSignedIn ? handleReply : undefined}
      onEditComment={isSignedIn ? handleEditComment : undefined}
      onDeleteComment={isSignedIn ? handleDeleteComment : undefined}
    />
  );
}
