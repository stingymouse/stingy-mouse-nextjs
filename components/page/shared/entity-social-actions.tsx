"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { BookFilled, BookOutlined, EyeFilled, EyeOutlined } from "@ant-design/icons";
import { App as AntdApp, Button, Modal, Tooltip } from "antd";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { SiteNotificationPanel } from "@/components/page/shared/site-notification-panel";
import { WatchItemManagementDrawer } from "@/components/page/settings/watch-item-management-drawer";
import { useAuth } from "@/components/providers/auth-provider";
import { buildLoginHref } from "@/lib/auth-redirect";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { EntityKind } from "@/lib/stingy-mouse-api";

type SocialEntityType = EntityKind | "program";

type EntitySocialActionsProps = {
  entityId: string;
  entityType: SocialEntityType;
  inline?: boolean;
  className?: string;
};

type SocialCountChangeDetail = {
  entityId: string;
  entityType: SocialEntityType;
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
        active ? "text-[#c2415c] dark:text-[#fb7185]" : "text-[var(--sm-link)]",
      ].join(" ")}
      fill="currentColor"
    >
      <path d="M12 21.35 10.55 20C5.4 15.24 2 12.09 2 8.25 2 5.1 4.42 2.75 7.5 2.75c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.35 5.5 5.5 0 3.84-3.4 6.99-8.55 11.76L12 21.35Z" />
    </svg>
  );
}

function readEntityIds(value: unknown, state: "watch" | "like") {
  if (!Array.isArray(value)) return new Set<string>();
  return new Set(
    value
      .map((entry) => asRecord(entry))
      .filter((entry) =>
        state === "watch"
          ? entry?.watching !== false
          : entry?.mood === undefined || entry.mood === 1,
      )
      .map((entry) =>
        typeof entry?.entity_id === "string" ? entry.entity_id : null,
      )
      .filter((entry): entry is string => Boolean(entry)),
  );
}

function dispatchSocialCountChange(detail: SocialCountChangeDetail) {
  window.dispatchEvent(
    new CustomEvent<SocialCountChangeDetail>("entity-social-count-change", {
      detail,
    }),
  );
}

export function EntitySocialActions({
  entityId,
  entityType,
  inline = false,
  className,
}: EntitySocialActionsProps) {
  const { message } = AntdApp.useApp();
  const pathname = usePathname();
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const copy = getEntityDetailMessages(locale).socialActions;
  const siteWatchMessages = getCommonMessages(locale).siteWatch;
  const [override, setOverride] = React.useState<{
    id: string;
    enabled: boolean;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [siteModalOpen, setSiteModalOpen] = React.useState(false);
  const isNews = entityType === "news";
  const isProgram = entityType === "program";
  const isLikeEntity = isNews || isProgram;
  const isItem = entityType === "item";
  const profile = asRecord(auth.profile);
  const savedIds = isLikeEntity
    ? readEntityIds(
        profile?.User_reaction ?? profile?.User_mood_foreign_entity,
        "like",
      )
    : readEntityIds(profile?.User_watch, "watch");
  const sourceKey = `${auth.user?.uid ?? "anonymous"}:${entityType}:${entityId}`;
  const enabled =
    override?.id === sourceKey ? override.enabled : savedIds.has(entityId);
  const label = isLikeEntity
    ? enabled
      ? copy.likedLabel
      : copy.likeLabel
    : isItem
      ? enabled
        ? copy.watchingLabel
        : copy.watchLabel
      : enabled
        ? copy.bookmarkedLabel
        : copy.bookmarkLabel;
  const tooltip = auth.user
    ? isLikeEntity
      ? copy.tooltipLike(enabled)
      : isItem
        ? copy.tooltipWatch(enabled)
        : copy.tooltipBookmark(enabled)
    : isLikeEntity
      ? copy.tooltipSignInToLike
      : isItem
        ? copy.tooltipSignInToWatch
        : copy.tooltipSignInToBookmark;
  const icon = isLikeEntity ? (
    <HeartIcon active={enabled} />
  ) : isItem ? (
    enabled ? (
      <EyeFilled aria-hidden="true" className="text-[16px]" />
    ) : (
      <EyeOutlined aria-hidden="true" className="text-[16px]" />
    )
  ) : enabled ? (
    <BookFilled aria-hidden="true" className="text-[16px]" />
  ) : (
    <BookOutlined aria-hidden="true" className="text-[16px]" />
  );

  function dispatchDelta(delta: number) {
    dispatchSocialCountChange({
      entityId,
      entityType,
      ...(isLikeEntity ? { likeDelta: delta } : { watchDelta: delta }),
    });
  }

  async function save() {
    if (!auth.user) return;
    if (isItem && enabled) {
      setDrawerOpen(true);
      return;
    }
    const nextEnabled = !enabled;
    const delta = nextEnabled ? 1 : -1;
    setOverride({ id: sourceKey, enabled: nextEnabled });
    setSaving(true);
    dispatchDelta(delta);
    try {
      await fetchBackendWithAuth(
        isNews
          ? `/news/like/${encodeURIComponent(entityId)}`
          : isProgram
            ? `/program/like/${encodeURIComponent(entityId)}`
            : "/user-watch/watch",
        {
          method: "PUT",
          body: JSON.stringify(
            isLikeEntity
              ? { enabled: nextEnabled }
              : { id: entityId, type: entityType, enabled: nextEnabled },
          ),
        },
      );
      await auth.refreshProfile().catch(() => undefined);
      if (nextEnabled && isItem) setDrawerOpen(true);
      if (nextEnabled && entityType === "site") setSiteModalOpen(true);
    } catch (error) {
      console.error(error);
      setOverride({ id: sourceKey, enabled });
      dispatchDelta(-delta);
      message.error(
        isLikeEntity
          ? copy.errors.like
          : isItem
            ? copy.errors.watch
            : copy.errors.bookmark,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      data-component="EntitySocialActions"
      className={[
        inline
          ? "inline-flex shrink-0 items-center"
          : "border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Tooltip title={tooltip}>
        {auth.user ? (
          <Button
            block={!inline}
            size="large"
            icon={icon}
            loading={saving}
            aria-pressed={enabled}
            onClick={() => void save()}
            className={[
              "!flex !h-11 !items-center !justify-center !gap-2 !rounded-[var(--sm-radius-md)] !border !px-4 !text-sm !font-medium !leading-none [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center [&_.ant-btn-icon+span]:!inline-flex [&_.ant-btn-icon+span]:!items-center",
              enabled
                ? "!border-[var(--sm-brand-500)] !bg-[var(--sm-surface-tint)] !text-[var(--sm-link)]"
                : "!border-[var(--sm-border)] !bg-[var(--sm-surface)] !text-[var(--sm-text-secondary)] hover:!border-[var(--sm-border-strong)] hover:!text-[var(--sm-text)]",
            ].join(" ")}
          >
            {label}
          </Button>
        ) : (
          <AppButtonLink
            href={buildLoginHref(pathname)}
            block={!inline}
            size="large"
            className="h-11"
          >
            <span className="inline-flex items-center gap-2">
              {icon}
              {label}
            </span>
          </AppButtonLink>
        )}
      </Tooltip>
      {isItem ? (
        <WatchItemManagementDrawer
          open={drawerOpen}
          item={{ pkey: entityId }}
          locale={locale}
          onClose={() => setDrawerOpen(false)}
          onUnwatched={() => {
            setOverride({ id: sourceKey, enabled: false });
            dispatchDelta(-1);
            setDrawerOpen(false);
          }}
        />
      ) : null}
      {entityType === "site" ? (
        <Modal
          open={siteModalOpen}
          onCancel={() => setSiteModalOpen(false)}
          footer={null}
          title={siteWatchMessages.notification}
          width={760}
        >
          <SiteNotificationPanel
            siteId={entityId}
            messages={siteWatchMessages}
          />
        </Modal>
      ) : null}
    </div>
  );
}
