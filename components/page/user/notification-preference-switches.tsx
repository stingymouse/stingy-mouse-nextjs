"use client";

import React from "react";
import { InfoCircleOutlined } from "@ant-design/icons";
import { App as AntdApp, Switch, Tooltip } from "antd";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import { refreshNotifications } from "@/lib/notifications";

type NotificationPreferenceSwitchesProps = {
  id?: string;
  size?: "compact" | "default";
};

function isOutAppHighlightParam(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const highlight = new URLSearchParams(window.location.search).get("highlight");
  return highlight === "out-app";
}

export function NotificationPreferenceSwitches({
  id = "notification-preferences",
  size = "compact",
}: NotificationPreferenceSwitchesProps) {
  const isCompact = size === "compact";
  const { message: antdMessage } = AntdApp.useApp();
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const settingsMessages = getCommonMessages(locale).settings;
  const profile = asRecord(auth.profile);

  const [notificationOverride, setNotificationOverride] = React.useState<
    boolean | null
  >(null);
  const [externalNotificationOverride, setExternalNotificationOverride] =
    React.useState<boolean | null>(null);
  const [highlightOutApp, setHighlightOutApp] = React.useState<boolean>(
    isOutAppHighlightParam,
  );
  const outAppRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (highlightOutApp && outAppRef.current?.scrollIntoView) {
      outAppRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [highlightOutApp]);

  const profileNotificationEnabled =
    profile?.notification === 1 ||
    profile?.notification === "1" ||
    profile?.notification === true;
  const profileExternalNotificationEnabled =
    profile?.external_notification === undefined ||
    profile?.external_notification === null
      ? true
      : profile.external_notification === 1 ||
        profile.external_notification === "1" ||
        profile.external_notification === true;

  const notificationEnabled =
    notificationOverride ?? profileNotificationEnabled;
  const externalNotificationEnabled =
    externalNotificationOverride ?? profileExternalNotificationEnabled;

  async function saveNotification(checked: boolean) {
    setNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          notification: checked ? 1 : 0,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      void refreshNotifications();
      antdMessage.success(settingsMessages.notificationsUpdated);
    } catch (error) {
      console.error(error);
      setNotificationOverride(null);
      antdMessage.error(settingsMessages.notificationsUpdateError);
    }
  }

  async function saveExternalNotification(checked: boolean) {
    setHighlightOutApp(false);
    setExternalNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          external_notification: checked ? 1 : 0,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      void refreshNotifications();
      antdMessage.success(settingsMessages.notificationsUpdated);
    } catch (error) {
      console.error(error);
      setExternalNotificationOverride(null);
      antdMessage.error(settingsMessages.notificationsUpdateError);
    }
  }

  return (
    <div
      id={id}
      className={[
        "flex scroll-mt-24 flex-wrap items-center",
        isCompact ? "gap-2.5" : "gap-3",
      ].join(" ")}
    >
      <div
        className={[
          "flex items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]",
          isCompact ? "gap-2 px-2.5 py-1" : "min-h-[42px] gap-3 px-4 py-2",
        ].join(" ")}
      >
        <Switch
          size={isCompact ? "small" : "default"}
          checked={notificationEnabled}
          checkedChildren={settingsMessages.on}
          aria-label={settingsMessages.inAppNotifications}
          onChange={(checked) => void saveNotification(checked)}
          className="settings-switch"
          unCheckedChildren={settingsMessages.off}
        />
        <span
          className={[
            "inline-flex items-center font-medium text-[var(--sm-text)]",
            isCompact ? "text-xs" : "text-sm",
          ].join(" ")}
        >
          {settingsMessages.inAppNotifications}
          <Tooltip title={settingsMessages.inAppNotificationsTooltip}>
            <InfoCircleOutlined
              className={[
                "cursor-help text-[var(--sm-text-muted)]",
                isCompact ? "ml-1" : "ml-1.5",
              ].join(" ")}
            />
          </Tooltip>
        </span>
      </div>

      <div
        ref={outAppRef}
        data-highlighted={highlightOutApp ? "true" : undefined}
        className={[
          "flex items-center rounded-[var(--sm-radius-md)] border transition-all",
          isCompact ? "gap-2 px-2.5 py-1" : "min-h-[42px] gap-3 px-4 py-2",
          highlightOutApp
            ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] ring-2 ring-[var(--sm-brand-500)]/40 shadow-sm"
            : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]",
        ].join(" ")}
      >
        <Switch
          size={isCompact ? "small" : "default"}
          checked={externalNotificationEnabled}
          checkedChildren={settingsMessages.on}
          aria-label={settingsMessages.externalNotifications}
          onChange={(checked) => void saveExternalNotification(checked)}
          className="settings-switch"
          unCheckedChildren={settingsMessages.off}
        />
        <span
          className={[
            "inline-flex items-center font-medium text-[var(--sm-text)]",
            isCompact ? "text-xs" : "text-sm",
          ].join(" ")}
        >
          {settingsMessages.externalNotifications}
          <Tooltip title={settingsMessages.externalNotificationsTooltip}>
            <InfoCircleOutlined
              className={[
                "cursor-help text-[var(--sm-text-muted)]",
                isCompact ? "ml-1" : "ml-1.5",
              ].join(" ")}
            />
          </Tooltip>
        </span>
      </div>
    </div>
  );
}
