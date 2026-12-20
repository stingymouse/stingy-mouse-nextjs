"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { App as AntdApp, Button, Modal, Tooltip } from "antd";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { PriceNotificationPanel } from "@/components/page/shared/price-notification-panel";
import { SiteNotificationPanel } from "@/components/page/shared/site-notification-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { buildLoginHref } from "@/lib/auth-redirect";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { EntityKind } from "@/lib/stingy-mouse-api";

type EntitySocialActionsProps = {
  entityId: string;
  entityType: EntityKind;
  className?: string;
};

type SocialCountChangeDetail = {
  entityId: string;
  entityType: EntityKind;
  watchDelta?: number;
  likeDelta?: number;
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

function dispatchSocialCountChange(detail: SocialCountChangeDetail) {
  window.dispatchEvent(
    new CustomEvent<SocialCountChangeDetail>("entity-social-count-change", { detail }),
  );
}

export function EntitySocialActions({
  entityId,
  entityType,
  className,
}: EntitySocialActionsProps) {
  const { message } = AntdApp.useApp();
  const pathname = usePathname();
  const auth = useAuth();
  const { locale } = useLocale();
  const entityDetail = getEntityDetailMessages(locale);
  const watchListMessages = getCommonMessages(locale).settings.watchList;
  const siteWatchMessages = getCommonMessages(locale).siteWatch;
  const loginHref = buildLoginHref(pathname);
  const [watchingOverride, setWatchingOverride] = React.useState<boolean | null>(null);
  const [likingOverride, setLikingOverride] = React.useState<boolean | null>(null);
  const [savingWatch, setSavingWatch] = React.useState(false);
  const [savingLike, setSavingLike] = React.useState(false);
  const [watchModalOpen, setWatchModalOpen] = React.useState(false);

  const { profileWatching, profileLiking } = React.useMemo(() => {
    const profile = asRecord(auth.profile);
    const watchedIds = readEntityIds(profile?.User_watch);
    const likedIds = readEntityIds(
      profile?.User_reaction ?? profile?.User_mood_foreign_entity,
    );

    return {
      profileWatching: watchedIds.has(entityId),
      profileLiking: likedIds.has(entityId),
    };
  }, [auth.profile, entityId]);
  const watching = watchingOverride ?? profileWatching;
  const liking = likingOverride ?? profileLiking;
  const isNews = entityType === "news";

  React.useEffect(() => {
    if (!isNews) {
      return;
    }
    const handleAutoInterest = (event: Event) => {
      const detail = (event as CustomEvent<{ entityId?: string }>).detail;
      if (detail?.entityId !== entityId || watching) {
        return;
      }
      setWatchingOverride(true);
      dispatchSocialCountChange({ entityId, entityType, watchDelta: 1 });
    };
    window.addEventListener("entity-auto-interest", handleAutoInterest);
    return () =>
      window.removeEventListener("entity-auto-interest", handleAutoInterest);
  }, [entityId, entityType, isNews, watching]);

  const toggleWatch = React.useCallback(async () => {
    if (!auth.user) {
      return;
    }

    const nextWatching = !watching;
    const watchDelta = nextWatching ? 1 : -1;

    setWatchingOverride(nextWatching);
    setSavingWatch(true);
    dispatchSocialCountChange({ entityId, entityType, watchDelta });

    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: entityId,
          type: entityType,
          enabled: nextWatching,
        }),
      });

      // Issue #75: watching an item opens the price-alert settings popup so
      // users can configure thresholds right away. Issue #78: watching a site
      // opens the site-notification popup (frequency choice, no threshold).
      // Brand watches keep the plain toggle.
      if (
        nextWatching &&
        (entityType === "item" || entityType === "site")
      ) {
        setWatchModalOpen(true);
      }
    } catch (error) {
      console.error(error);
      setWatchingOverride(watching);
      dispatchSocialCountChange({ entityId, entityType, watchDelta: -watchDelta });
      message.error(
        isNews
          ? entityDetail.socialActions.errors.interest
          : entityDetail.socialActions.errors.watch,
      );
    } finally {
      setSavingWatch(false);
    }
  }, [auth.user, entityId, entityType, isNews, message, watching, entityDetail]);

  const toggleLike = React.useCallback(async () => {
    if (!auth.user) {
      return;
    }

    const nextLiking = !liking;
    const likeDelta = nextLiking ? 1 : -1;

    setLikingOverride(nextLiking);
    setSavingLike(true);
    dispatchSocialCountChange({ entityId, entityType, likeDelta });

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
      setLikingOverride(liking);
      dispatchSocialCountChange({ entityId, entityType, likeDelta: -likeDelta });
      message.error(entityDetail.socialActions.errors.like);
    } finally {
      setSavingLike(false);
    }
  }, [auth.user, entityId, entityType, liking, message, entityDetail]);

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
              ? isNews
                ? entityDetail.socialActions.tooltipInterest(watching)
                : entityDetail.socialActions.tooltipWatch(watching)
              : isNews
                ? entityDetail.socialActions.tooltipSignInToInterest
                : entityDetail.socialActions.tooltipSignInToWatch
          }
        >
          {auth.user ? (
            <Button
              block
              size="large"
              icon={<span aria-hidden="true">{isNews ? "🙋" : "👀"}</span>}
              loading={savingWatch}
              onClick={() => void toggleWatch()}
              className={[
                "!flex !h-11 !items-center !justify-center !gap-2 !rounded-[var(--sm-radius-md)] !border !px-4 !text-sm !font-medium !leading-none [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center [&_.ant-btn-icon+span]:!inline-flex [&_.ant-btn-icon+span]:!items-center",
                watching
                  ? "!border-[var(--sm-brand-500)] !bg-[var(--sm-surface-tint)] !text-[var(--sm-link)]"
                  : "!border-[var(--sm-border)] !bg-[var(--sm-surface)] !text-[var(--sm-text-secondary)] hover:!border-[var(--sm-border-strong)] hover:!text-[var(--sm-text)]",
              ].join(" ")}
            >
              {watching
                ? isNews
                  ? entityDetail.socialActions.interestedLabel
                  : entityDetail.socialActions.watchingLabel
                : isNews
                  ? entityDetail.socialActions.interestLabel
                  : entityDetail.socialActions.watchLabel}
            </Button>
          ) : (
            <AppButtonLink
              href={loginHref}
              block
              size="large"
              className="h-11"
            >
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">{isNews ? "🙋" : "👀"}</span>
                {isNews
                  ? entityDetail.socialActions.interestLabel
                  : entityDetail.socialActions.watchLabel}
              </span>
            </AppButtonLink>
          )}
        </Tooltip>

        <Tooltip
          title={
            auth.user
              ? entityDetail.socialActions.tooltipLike(liking)
              : entityDetail.socialActions.tooltipSignInToLike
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
                "!flex !h-11 !items-center !justify-center !gap-2 !border !px-4 !text-sm !font-medium !leading-none [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center [&_.ant-btn-icon+span]:!inline-flex [&_.ant-btn-icon+span]:!items-center",
                liking
                  ? "!border-[var(--sm-accent-coral)] !bg-[var(--sm-surface-tint)] !text-[var(--sm-accent-coral)]"
                  : "!border-[var(--sm-border)] !bg-[var(--sm-surface)] !text-[var(--sm-text-secondary)] hover:!border-[var(--sm-border-strong)] hover:!text-[var(--sm-text)]",
              ].join(" ")}
            >
              {liking
                ? entityDetail.socialActions.likedLabel
                : entityDetail.socialActions.likeLabel}
            </Button>
          ) : (
            <AppButtonLink
              href={loginHref}
              block
              size="large"
              className="h-11"
            >
              <span className="inline-flex items-center gap-2">
                <HeartIcon />
                {entityDetail.socialActions.likeLabel}
              </span>
            </AppButtonLink>
          )}
        </Tooltip>
      </div>

      <Modal
        open={watchModalOpen}
        onCancel={() => setWatchModalOpen(false)}
        footer={null}
        title={
          entityType === "site"
            ? siteWatchMessages.notification
            : watchListMessages.notification
        }
        width={760}
      >
        {entityType === "site" ? (
          <SiteNotificationPanel
            siteId={entityId}
            messages={siteWatchMessages}
          />
        ) : (
          <PriceNotificationPanel
            itemId={entityId}
            messages={watchListMessages}
          />
        )}
      </Modal>
    </div>
  );
}
