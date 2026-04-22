"use client";

import Link from "next/link";
import React from "react";
import { App as AntdApp, Button, Tooltip } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { entityDetailEn } from "@/i18n/en/entity-detail";
import type { EntityKind } from "@/lib/stingy-mouse-api";

type EntitySocialActionsProps = {
  entityId: string;
  entityType: EntityKind;
  className?: string;
};

function HeartIcon({ active = false }: { active?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={[
        "h-[18px] w-[18px] shrink-0",
        active ? "text-[#c2415c]" : "text-[#74a4aa]",
      ].join(" ")}
      fill="currentColor"
    >
      <path d="M12 21.35 10.55 20C5.4 15.24 2 12.09 2 8.25 2 5.1 4.42 2.75 7.5 2.75c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.35 5.5 5.5 0 3.84-3.4 6.99-8.55 11.76L12 21.35Z" />
    </svg>
  );
}

function asRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readEntityIds(value: unknown) {
  if (!Array.isArray(value)) {
    return new Set<string>();
  }

  return new Set(
    value
      .map((entry) => asRecord(entry))
      .map((entry) => (typeof entry?.entity_id === "string" ? entry.entity_id : null))
      .filter((entry): entry is string => Boolean(entry)),
  );
}

export function EntitySocialActions({
  entityId,
  entityType,
  className,
}: EntitySocialActionsProps) {
  const { message } = AntdApp.useApp();
  const auth = useAuth();
  const [watching, setWatching] = React.useState(false);
  const [liking, setLiking] = React.useState(false);
  const [savingWatch, setSavingWatch] = React.useState(false);
  const [savingLike, setSavingLike] = React.useState(false);

  React.useEffect(() => {
    const profile = asRecord(auth.profile);
    const watchedIds = readEntityIds(profile?.User_watch);
    const likedIds = readEntityIds(profile?.User_mood_foreign_entity);

    setWatching(watchedIds.has(entityId));
    setLiking(likedIds.has(entityId));
  }, [auth.profile, entityId]);

  const toggleWatch = React.useCallback(async () => {
    if (!auth.user) {
      return;
    }

    const nextWatching = !watching;

    setWatching(nextWatching);
    setSavingWatch(true);

    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: entityId,
          type: entityType,
          enabled: nextWatching,
        }),
      });
    } catch (error) {
      console.error(error);
      setWatching(!nextWatching);
      message.error(entityDetailEn.socialActions.errors.watch);
    } finally {
      setSavingWatch(false);
    }
  }, [auth.user, entityId, entityType, message, watching]);

  const toggleLike = React.useCallback(async () => {
    if (!auth.user) {
      return;
    }

    const nextLiking = !liking;

    setLiking(nextLiking);
    setSavingLike(true);

    try {
      await fetchBackendWithAuth("/user-mood-entity/like", {
        method: "PUT",
        body: JSON.stringify({
          id: entityId,
          type: entityType,
          mood: nextLiking,
        }),
      });
    } catch (error) {
      console.error(error);
      setLiking(!nextLiking);
      message.error(entityDetailEn.socialActions.errors.like);
    } finally {
      setSavingLike(false);
    }
  }, [auth.user, entityId, entityType, liking, message]);

  return (
    <div
      data-component="EntitySocialActions"
      className={[
        "border-b border-[#d8f2f2] bg-[linear-gradient(180deg,#fcffff,#f1fbfb)] p-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Tooltip
          title={
            auth.user
              ? entityDetailEn.socialActions.tooltipWatch(watching)
              : entityDetailEn.socialActions.tooltipSignInToWatch
          }
        >
          {auth.user ? (
            <Button
              block
              size="large"
              icon={<span aria-hidden="true">👀</span>}
              loading={savingWatch}
              onClick={() => void toggleWatch()}
              className={[
                "!flex !h-11 !items-center !justify-center !gap-2 !rounded-none !border !px-4 !text-sm !font-medium !leading-none [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center [&_.ant-btn-icon+span]:!inline-flex [&_.ant-btn-icon+span]:!items-center",
                watching
                  ? "!border-[#00b3b3] !bg-[#e8f9f9] !text-[#007c83]"
                  : "!border-[#d6f0f0] !bg-white !text-[#41686f] hover:!border-[#00b3b3] hover:!text-[#0a3940]",
              ].join(" ")}
            >
              {watching
                ? entityDetailEn.socialActions.watchingLabel
                : entityDetailEn.socialActions.watchLabel}
            </Button>
          ) : (
            <Link
              href="/login"
              className="flex h-11 items-center justify-center rounded-none border border-[#d6f0f0] bg-white px-4 text-sm font-medium text-[#41686f] transition hover:border-[#00b3b3] hover:text-[#0a3940]"
            >
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">👀</span>
                {entityDetailEn.socialActions.watchLabel}
              </span>
            </Link>
          )}
        </Tooltip>

        <Tooltip
          title={
            auth.user
              ? entityDetailEn.socialActions.tooltipLike(liking)
              : entityDetailEn.socialActions.tooltipSignInToLike
          }
        >
          {auth.user ? (
            <Button
              block
              size="large"
              icon={<HeartIcon active={liking} />}
              loading={savingLike}
              onClick={() => void toggleLike()}
              className={[
                "!flex !h-11 !items-center !justify-center !gap-2 !rounded-none !border !px-4 !text-sm !font-medium !leading-none [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center [&_.ant-btn-icon+span]:!inline-flex [&_.ant-btn-icon+span]:!items-center",
                liking
                  ? "!border-[#ffccd5] !bg-[#fff3f5] !text-[#c2415c]"
                  : "!border-[#d6f0f0] !bg-white !text-[#41686f] hover:!border-[#00b3b3] hover:!text-[#0a3940]",
              ].join(" ")}
            >
              {liking
                ? entityDetailEn.socialActions.likedLabel
                : entityDetailEn.socialActions.likeLabel}
            </Button>
          ) : (
            <Link
              href="/login"
              className="flex h-11 items-center justify-center rounded-none border border-[#d6f0f0] bg-white px-4 text-sm font-medium text-[#41686f] transition hover:border-[#00b3b3] hover:text-[#0a3940]"
            >
              <span className="inline-flex items-center gap-2">
                <HeartIcon />
                {entityDetailEn.socialActions.likeLabel}
              </span>
            </Link>
          )}
        </Tooltip>
      </div>
    </div>
  );
}
