"use client";

import {
  App as AntdApp,
  Button,
  Checkbox,
  Divider,
  Form,
  Radio,
  Skeleton,
} from "antd";
import React from "react";

import {
  readBooleanLike,
  readStringArray,
  readTrimmedString,
} from "@/components/page/shared/entity-detail-format";
import type { NotificationDeliveryMessages } from "@/components/page/shared/notification-messages";
import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type SiteNotificationMessages = NotificationDeliveryMessages & {
  intro: string;
  enableSiteNotifications: string;
};

type SiteNotificationFormValues = {
  enabled: boolean;
  frequency: "now" | "day" | "week";
  method: "email" | "text";
};

type SiteNotificationPanelProps = {
  siteId: string;
  messages: SiteNotificationMessages;
  introClassName?: string;
  onSaved?: (record: EntityRecord | null) => void | Promise<void>;
};

const defaultSiteNotificationFormValues: SiteNotificationFormValues = {
  enabled: false,
  frequency: "now",
  method: "email",
};

function buildSiteNotificationFormValues(
  record: EntityRecord | null,
): SiteNotificationFormValues {
  if (!record) {
    return defaultSiteNotificationFormValues;
  }
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];
  return {
    enabled: readBooleanLike(record.enabled),
    frequency: frequency === "day" || frequency === "week" ? frequency : "now",
    method: method === "text" ? "text" : "email",
  };
}

export function SiteNotificationPanel({
  siteId,
  messages,
  introClassName = "mb-4 text-sm text-[var(--sm-text-secondary)]",
  onSaved,
}: SiteNotificationPanelProps) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<SiteNotificationFormValues>();
  const [notificationRecord, setNotificationRecord] =
    React.useState<EntityRecord | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const syncingFormRef = React.useRef(false);
  const notificationEnabled = Form.useWatch("enabled", form) ?? false;

  const applyRecordToForm = React.useCallback(
    (record: EntityRecord | null) => {
      syncingFormRef.current = true;
      form.setFieldsValue(buildSiteNotificationFormValues(record));
      setDirty(false);
      void Promise.resolve().then(() => {
        syncingFormRef.current = false;
      });
    },
    [form],
  );

  const loadSeqRef = React.useRef(0);

  const loadNotification = React.useEffectEvent(async () => {
    const requestId = ++loadSeqRef.current;
    setLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        "/user/site-notification/get",
        {
          method: "POST",
          body: JSON.stringify({ site: siteId }),
        },
      );
      if (requestId !== loadSeqRef.current) {
        return;
      }
      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyRecordToForm(record);
    } catch (error) {
      if (requestId !== loadSeqRef.current) {
        return;
      }
      console.error(error);
      message.error(getBackendErrorMessage(error, messages.alertLoadError));
      setNotificationRecord(null);
      applyRecordToForm(null);
    } finally {
      if (requestId === loadSeqRef.current) {
        setLoading(false);
      }
    }
  });

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadNotification();
    }, 0);
    return () => {
      loadSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [siteId]);

  async function handleSave() {
    try {
      const values = await form.validateFields();
      const fallbackValues = buildSiteNotificationFormValues(notificationRecord);
      setSaving(true);
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        "/user/site-notification/set",
        {
          method: "POST",
          body: JSON.stringify({
            site: siteId,
            enabled: Boolean(values.enabled),
            frequency: values.frequency ?? fallbackValues.frequency,
            method: values.method ?? fallbackValues.method,
          }),
        },
      );
      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyRecordToForm(record);
      message.success(messages.alertSaved);
      await auth.refreshProfile().catch(() => undefined);
      await onSaved?.(record);
    } catch (error) {
      if (typeof error === "object" && error && "errorFields" in error) {
        return;
      }
      console.error(error);
      message.error(getBackendErrorMessage(error, messages.alertSaveError));
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    applyRecordToForm(notificationRecord);
  }

  if (loading) {
    return <Skeleton active paragraph={{ rows: 5 }} />;
  }

  return (
    <div>
      <p className={introClassName}>{messages.intro}</p>

      <Form<SiteNotificationFormValues>
        form={form}
        layout="vertical"
        initialValues={defaultSiteNotificationFormValues}
        onValuesChange={() => {
          if (!syncingFormRef.current) {
            setDirty(true);
          }
        }}
      >
        <Form.Item name="enabled" valuePropName="checked" className="!mb-4">
          <Checkbox>{messages.enableSiteNotifications}</Checkbox>
        </Form.Item>

        {notificationEnabled ? (
          <>
            <Divider plain>{messages.deliverFrequency}</Divider>
            <Form.Item name="frequency">
              <Radio.Group>
                <Radio value="now">{messages.frequencyNow}</Radio>
                <Radio value="day">{messages.frequencyDay}</Radio>
                <Radio value="week">{messages.frequencyWeek}</Radio>
              </Radio.Group>
            </Form.Item>

            <Divider plain>{messages.notificationMethod}</Divider>
            <Form.Item name="method">
              <Radio.Group>
                <Radio value="email">{messages.email}</Radio>
                <Radio value="text" disabled>
                  {messages.text}
                </Radio>
              </Radio.Group>
            </Form.Item>
            <p className="mb-4 text-xs text-[var(--sm-text-muted)]">
              {messages.textUnavailable}
            </p>
          </>
        ) : null}

        {dirty ? (
          <div className="flex justify-end gap-2">
            <Button
              onClick={handleCancel}
              disabled={saving}
              className="!rounded-[var(--sm-radius-md)]"
            >
              {messages.cancel}
            </Button>
            <Button
              type="primary"
              loading={saving}
              onClick={handleSave}
              className="!rounded-[var(--sm-radius-md)] !px-5 !font-semibold !shadow-none"
            >
              {messages.save}
            </Button>
          </div>
        ) : null}
      </Form>
    </div>
  );
}