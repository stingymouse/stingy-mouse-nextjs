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
};

export function NotificationPreferenceSwitches({
  id = "notification-preferences",
}: NotificationPreferenceSwitchesProps) {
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
      className="flex scroll-mt-24 flex-wrap items-center gap-2.5"
    >
      <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1">
        <Switch
          size="small"
          checked={notificationEnabled}
          checkedChildren={settingsMessages.on}
          aria-label={settingsMessages.inAppNotifications}
          onChange={(checked) => void saveNotification(checked)}
          className="settings-switch"
          unCheckedChildren={settingsMessages.off}
        />
        <span className="inline-flex items-center text-xs font-medium text-[var(--sm-text)]">
          {settingsMessages.inAppNotifications}
          <Tooltip title={settingsMessages.inAppNotificationsTooltip}>
            <InfoCircleOutlined className="ml-1 cursor-help text-[var(--sm-text-muted)]" />
          </Tooltip>
        </span>
      </div>

      <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1">
        <Switch
          size="small"
          checked={externalNotificationEnabled}
          checkedChildren={settingsMessages.on}
          aria-label={settingsMessages.externalNotifications}
          onChange={(checked) => void saveExternalNotification(checked)}
          className="settings-switch"
          unCheckedChildren={settingsMessages.off}
        />
        <span className="inline-flex items-center text-xs font-medium text-[var(--sm-text)]">
          {settingsMessages.externalNotifications}
          <Tooltip title={settingsMessages.externalNotificationsTooltip}>
            <InfoCircleOutlined className="ml-1 cursor-help text-[var(--sm-text-muted)]" />
          </Tooltip>
        </span>
      </div>
    </div>
  );
}
