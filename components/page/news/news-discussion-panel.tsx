"use client";

import Link from "next/link";
import React from "react";
import { App as AntdApp, Avatar, Empty, Pagination } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import { EntityReviewComposer } from "@/components/page/shared/entity-review-composer";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { newsDetailEn } from "@/i18n/en/news-detail";
import { EntityExperienceBundle, LegacyEntity } from "@/lib/stingy-mouse-api";

type NewsDiscussionPanelProps = {
  entityId: string;
  entity: LegacyEntity | null;
  initialExperiences: EntityExperienceBundle | null;
};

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

type ExperienceOption = {
  pkey?: string;
  name?: string | null;
};

type ReactionRecord = {
  pkey: string;
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readObject(value: unknown) {
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readExperienceCount(entry: LegacyEntity) {
  const countValue = entry._count;

  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
  }

  return 0;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getUserLabel(user: CommentRecord["User"] | ReviewRecord["User"]) {
  if (!user) {
    return newsDetailEn.discussion.fallbackUser;
  }

  if (typeof user.name === "string" && user.name.trim()) {
    return user.name.trim();
  }

  if ("email" in user && typeof user.email === "string" && user.email.trim()) {
    return user.email.trim();
  }

  return newsDetailEn.discussion.fallbackUser;
}

function getUserInitial(user: CommentRecord["User"] | ReviewRecord["User"]) {
  return getUserLabel(user).charAt(0).toUpperCase();
}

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

const DISCUSSION_PAGE_SIZE = 10;

export function NewsDiscussionPanel({
  entityId,
  entity,
  initialExperiences,
}: NewsDiscussionPanelProps) {
  const { message } = AntdApp.useApp();
  const auth = useAuth();

  const [experiences, setExperiences] = React.useState<EntityExperienceBundle | null>(
    initialExperiences,
  );
  const [comments, setComments] = React.useState<CommentRecord[]>([]);
  const [reviews, setReviews] = React.useState<ReviewRecord[]>([]);
  const [myReview, setMyReview] = React.useState<ReviewRecord | null>(null);
  const [experienceOptions, setExperienceOptions] = React.useState<ExperienceOption[]>([]);
  const [selectedExperienceNames, setSelectedExperienceNames] = React.useState<string[]>([]);
  const [draftText, setDraftText] = React.useState("");
  const [reviewStars, setReviewStars] = React.useState(0);
  const [loadingExperiences, setLoadingExperiences] = React.useState(false);
  const [loadingComments, setLoadingComments] = React.useState(false);
  const [loadingReviews, setLoadingReviews] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [discussionPage, setDiscussionPage] = React.useState(1);
  const [reactingIds, setReactingIds] = React.useState<Record<string, boolean>>({});

  const loadComments = React.useCallback(async () => {
    setLoadingComments(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: CommentRecord[] }>(
        `/comment/get/${entityId}`,
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 20,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );

      setComments(unwrapBackendData(response) ?? []);
    } finally {
      setLoadingComments(false);
    }
  }, [entityId]);

  const loadReviews = React.useCallback(async () => {
    setLoadingReviews(true);

    try {
      const [listResponse, myResponse] = await Promise.all([
        fetchBackendWithAuth<{ data?: ReviewRecord[] }>(`/rating/list-review/${entityId}`, {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 12,
            orderField: "updated_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        }),
        auth.profile
          ? fetchBackendWithAuth<{ data?: ReviewRecord | null }>(`/rating/my/${entityId}`)
          : Promise.resolve(null),
      ]);

      const nextMyReview = unwrapBackendData(myResponse) ?? null;
      setReviews(unwrapBackendData(listResponse) ?? []);
      setMyReview(nextMyReview);
      setReviewStars(ratingToStars(nextMyReview?.rating));
    } finally {
      setLoadingReviews(false);
    }
  }, [auth.profile, entityId]);

  const loadExperienceOptions = React.useCallback(async () => {
    try {
      const response = await fetchBackendWithAuth<{ data?: ExperienceOption[] }>(
        "/experience/all",
      );
      setExperienceOptions(unwrapBackendData(response) ?? []);
    } catch {
      setExperienceOptions([]);
    }
  }, []);

  const loadExperiences = React.useCallback(async () => {
    if (!auth.profile || auth.loading) {
      setExperiences((current) =>
        current ? { all: current.all ?? [], self: null } : initialExperiences,
      );
      setSelectedExperienceNames([]);
      return;
    }

    setLoadingExperiences(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: EntityExperienceBundle }>(
        `/experience/eid/${entityId}`,
      );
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
    } finally {
      setLoadingExperiences(false);
    }
  }, [auth.loading, auth.profile, entityId, initialExperiences]);

  React.useEffect(() => {
    void loadComments();
  }, [loadComments]);

  React.useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  React.useEffect(() => {
    void loadExperiences();
  }, [loadExperiences]);

  React.useEffect(() => {
    void loadExperienceOptions();
  }, [loadExperienceOptions]);

  const topExperiences = experiences?.all ?? [];
  const selfExperiences = experiences ? experiences.self : null;
  const currentSelfExperienceNames =
    selfExperiences?.map((entry) =>
      typeof entry.Experience === "object" &&
      entry.Experience &&
      "name" in entry.Experience &&
      typeof entry.Experience.name === "string"
        ? entry.Experience.name.trim()
        : null,
    ).filter((entry): entry is string => Boolean(entry)) ?? [];

  const submitContribution = React.useCallback(async () => {
    const trimmed = draftText.trim();
    const normalizedSelected = selectedExperienceNames
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);

    const existingNames = new Map(
      experienceOptions
        .filter(
          (entry): entry is ExperienceOption & { pkey: string; name: string } =>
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
        .sort()
        .join("|") !==
      currentSelfExperienceNames
        .map((entry) => normalizeExperienceName(entry))
        .sort()
        .join("|");

    if (!trimmed && reviewStars <= 0 && existed.length === 0 && fresh.length === 0) {
      message.error(newsDetailEn.discussion.messages.needInput);
      return;
    }

    setSubmitting(true);

    try {
      if (auth.profile && !loadingExperiences && tagsChanged) {
        const response = await fetchBackendWithAuth<{ data?: EntityExperienceBundle & { app?: ExperienceOption[] } }>(
          `/experience/set/${entityId}`,
          {
            method: "POST",
            body: JSON.stringify({
              experience: {
                existed,
                fresh,
              },
            }),
          },
        );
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
      }

      if (reviewStars > 0) {
        await fetchBackendWithAuth("/rating/rate", {
          method: "POST",
          body: JSON.stringify({
            eid: entityId,
            rating: Math.round(reviewStars * 2),
            review: trimmed,
          }),
        });
        message.success(newsDetailEn.discussion.messages.reviewSaved);
        await loadReviews();
      } else {
        await fetchBackendWithAuth(`/comment/create/${entityId}`, {
          method: "POST",
          body: JSON.stringify({ content: trimmed }),
        });
        message.success(newsDetailEn.discussion.messages.commentPosted);
        await loadComments();
      }

      setDraftText("");
      setReviewStars(0);
      if (auth.profile) {
        await loadExperiences();
      }
    } catch (error) {
      console.error(error);
      message.error(newsDetailEn.discussion.messages.submitFailed);
    } finally {
      setSubmitting(false);
    }
  }, [
    auth.profile,
    currentSelfExperienceNames,
    draftText,
    entityId,
    experienceOptions,
    loadComments,
    loadExperiences,
    loadReviews,
    loadingExperiences,
    message,
    reviewStars,
    selectedExperienceNames,
  ]);
  const discussionFeed = [
    ...comments.map((entry) => ({
      kind: "comment" as const,
      id: `comment-${entry.pkey}`,
      timestamp: entry.created_at ?? null,
      record: entry,
    })),
    ...reviews.map((entry) => ({
      kind: "review" as const,
      id: `review-${entry.pkey}`,
      timestamp: entry.updated_at ?? entry.created_at ?? null,
      record: entry,
    })),
  ].sort((left, right) => {
    const leftTime = left.timestamp ? new Date(left.timestamp).getTime() : 0;
    const rightTime = right.timestamp ? new Date(right.timestamp).getTime() : 0;
    return rightTime - leftTime;
  });
  const totalDiscussionPages = Math.max(
    1,
    Math.ceil(discussionFeed.length / DISCUSSION_PAGE_SIZE),
  );
  const paginatedDiscussionFeed = discussionFeed.slice(
    (discussionPage - 1) * DISCUSSION_PAGE_SIZE,
    discussionPage * DISCUSSION_PAGE_SIZE,
  );

  React.useEffect(() => {
    setDiscussionPage((current) => Math.min(current, totalDiscussionPages));
  }, [totalDiscussionPages]);

  const reactToActivity = React.useCallback(
    async (
      kind: "comment" | "review",
      record: CommentRecord | ReviewRecord,
      requestedMood: 1 | 2,
    ) => {
      if (!auth.user) {
        message.info(newsDetailEn.discussion.messages.signInToReact);
        return;
      }

      const nextMood = getReactionMood(record) === requestedMood ? 0 : requestedMood;
      const previousRecord = { ...record };

      setReactingIds((current) => ({ ...current, [record.pkey]: true }));

      if (kind === "comment") {
        setComments((current) =>
          current.map((entry) =>
            entry.pkey === record.pkey ? applyReaction(entry, nextMood) : entry,
          ),
        );
      } else {
        setReviews((current) =>
          current.map((entry) =>
            entry.pkey === record.pkey ? applyReaction(entry, nextMood) : entry,
          ),
        );
      }

      try {
        await fetchBackendWithAuth("/user-mood-activity/like", {
          method: "PUT",
          body: JSON.stringify({
            id: record.pkey,
            mood: nextMood,
          }),
        });
      } catch (error) {
        console.error(error);
        if (kind === "comment") {
          setComments((current) =>
            current.map((entry) =>
              entry.pkey === record.pkey ? previousRecord : entry,
            ),
          );
        } else {
          setReviews((current) =>
            current.map((entry) =>
              entry.pkey === record.pkey ? previousRecord : entry,
            ),
          );
        }
        message.error(newsDetailEn.discussion.messages.reactionFailed);
      } finally {
        setReactingIds((current) => {
          const next = { ...current };
          delete next[record.pkey];
          return next;
        });
      }
    },
    [auth.user, message],
  );

  return (
    <div className="space-y-6">
      <div className="border border-[#c8eeee] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_20px_50px_rgba(0,179,179,0.08)]">
        <div className="border border-[#daf3f3] bg-[linear-gradient(180deg,#fbffff,#f2fbfb)] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
            {newsDetailEn.discussion.communityTags}
          </p>
          {topExperiences.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {topExperiences.map((entry, index) => {
                const label =
                  typeof entry.name === "string"
                    ? entry.name
                    : newsDetailEn.discussion.experienceFallback(index);
                const count = readExperienceCount(entry);

                return (
                  <span
                    key={`${label}-${index}`}
                    className="rounded-full border border-[#cdeff0] bg-[#fbffff] px-3 py-1.5 text-sm font-medium text-[#315e65]"
                  >
                    {label} {count ? `(${count})` : ""}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-sm leading-6 text-[#467078]">
              {newsDetailEn.discussion.noTags}
            </p>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {loadingComments || loadingReviews ? (
            <p className="text-sm text-[#609197]">{newsDetailEn.discussion.loading}</p>
          ) : discussionFeed.length > 0 ? (
            <>
              {paginatedDiscussionFeed.map((entry) => (
                <div
                  key={entry.id}
                  className="border border-[#ddf3f3] bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-4"
                >
                  <div className="flex items-start gap-3">
                    <Avatar src={entry.record.User?.icon ?? undefined}>
                      {getUserInitial(entry.record.User)}
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="m-0 text-sm font-semibold text-[#0a3940]">
                          {getUserLabel(entry.record.User)}
                        </p>
                        {formatDateTime(entry.timestamp) ? (
                          <p className="m-0 text-xs uppercase tracking-[0.16em] text-[#7ca8ad]">
                            {formatDateTime(entry.timestamp)}
                          </p>
                        ) : null}
                      </div>

                      {entry.kind === "review" ? (
                        (entry.record as ReviewRecord).review &&
                        (entry.record as ReviewRecord).review?.trim() ? (
                          <p className="mt-3 text-sm leading-7 text-[#40686f]">
                            {(entry.record as ReviewRecord).review}
                          </p>
                        ) : (
                          <p className="mt-3 text-sm italic leading-7 text-[#7ca8ad]">
                            {newsDetailEn.discussion.noWrittenReview}
                          </p>
                        )
                      ) : (
                        <p className="mt-3 text-sm leading-7 text-[#40686f]">
                          {(entry.record as CommentRecord).content ?? ""}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={Boolean(reactingIds[entry.record.pkey])}
                          onClick={() =>
                            void reactToActivity(entry.kind, entry.record, 1)
                          }
                          className={[
                            "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-60",
                            entry.record.liking
                              ? "text-[#008f95]"
                              : "text-[#78a6ab] hover:text-[#315e65]",
                          ].join(" ")}
                        >
                          <span aria-hidden="true">👍🏻</span>
                          <span>{entry.record.likes ?? 0}</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(reactingIds[entry.record.pkey])}
                          onClick={() =>
                            void reactToActivity(entry.kind, entry.record, 2)
                          }
                          className={[
                            "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-60",
                            entry.record.disliking
                              ? "text-[#b45353]"
                              : "text-[#78a6ab] hover:text-[#315e65]",
                          ].join(" ")}
                        >
                          <span aria-hidden="true">👎🏻</span>
                          <span>{entry.record.dislikes ?? 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {discussionFeed.length > DISCUSSION_PAGE_SIZE ? (
                <div className="flex justify-end pt-2">
                  <Pagination
                    current={discussionPage}
                    pageSize={DISCUSSION_PAGE_SIZE}
                    total={discussionFeed.length}
                    onChange={setDiscussionPage}
                    showSizeChanger={false}
                  />
                </div>
              ) : null}
            </>
          ) : (
            <Empty description={newsDetailEn.discussion.noFeed} />
          )}
        </div>

        <div className="mt-6">
          {!auth.profile && !auth.loading ? (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cdeff0] bg-[#f4fcfc] px-5 py-8 text-sm leading-7 text-[#467078]">
              {newsDetailEn.discussion.signInCard}
              <div className="mt-4">
                <Link
                  href="/login"
                  className="inline-flex border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:border-[#008f95] hover:bg-[#008f95]"
                >
                  {newsDetailEn.discussion.goToLogin}
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <EntityReviewComposer
                title={newsDetailEn.discussion.composer.title}
                description={newsDetailEn.discussion.composer.description}
                rating={reviewStars}
                onRatingChange={setReviewStars}
                selectedExperienceNames={selectedExperienceNames}
                onExperienceChange={setSelectedExperienceNames}
                experienceOptions={experienceOptions}
                textValue={draftText}
                onTextChange={setDraftText}
                textPlaceholder={newsDetailEn.discussion.composer.placeholder}
                helperText={
                  reviewStars > 0
                    ? newsDetailEn.discussion.composer.helperUpdate
                    : newsDetailEn.discussion.composer.helperComment
                }
                submitting={submitting}
                onSubmit={() => void submitContribution()}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
