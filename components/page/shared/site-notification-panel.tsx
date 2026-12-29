"use client";

import { InfoCircleOutlined } from "@ant-design/icons";
import {
  App as AntdApp,
  Button,
  Checkbox,
  Form,
  InputNumber,
  Radio,
  Select,
  Skeleton,
} from "antd";
import Link from "next/link";
import React from "react";

import {
  readBooleanLike,
  readNumber,
  readStringArray,
  readTrimmedString,
} from "@/components/page/shared/entity-detail-format";
import type { NotificationDeliveryMessages } from "@/components/page/shared/notification-messages";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type SiteNotificationMessages = NotificationDeliveryMessages & {
  intro: string;
  enableSiteNotifications: string;
  anySiteNews?: string;
  percentDropLabel?: string;
  comparedToItem?: string;
};

type SiteNotificationComparison = "lt" | "lte" | "eq" | "gt" | "gte";
type SiteNotificationCriteriaType = "any" | "percent";

type SiteNotificationFormValues = {
  enabled: boolean;
  type: SiteNotificationCriteriaType;
  comparePercent: "lowest" | "last";
  percentValue: number | null;
  comparison: SiteNotificationComparison;
  frequency: "now" | "day" | "week";
  method: "email" | "text";
};

type ComparisonOption = { value: SiteNotificationComparison; label: string };

const COMPARISON_VALUES: SiteNotificationComparison[] = [
  "lt",
  "lte",
  "eq",
  "gt",
  "gte",
];

type SiteNotificationPanelProps = {
  siteId: string;
  messages: SiteNotificationMessages;
  introClassName?: string;
  onSaved?: (record: EntityRecord | null) => void | Promise<void>;
};

const defaultSiteNotificationFormValues: SiteNotificationFormValues = {
  enabled: false,
  type: "any",
  comparePercent: "lowest",
  percentValue: null,
  comparison: "gte",
  frequency: "now",
  method: "email",
};

function buildSiteNotificationFormValues(
  record: EntityRecord | null,
): SiteNotificationFormValues {
  if (!record) {
    return defaultSiteNotificationFormValues;
  }

  const criteriaType = readTrimmedString(record, "criteria_type") ?? "any";
  const isPercent = criteriaType.startsWith("percent_");
  const criteriaValue = readNumber(record.criteria_value);
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];
  const storedComparison = readTrimmedString(record, "comparison");

  return {
    enabled: readBooleanLike(record.enabled),
    type: isPercent ? "percent" : "any",
    comparePercent: criteriaType.endsWith("last") ? "last" : "lowest",
    percentValue: isPercent ? criteriaValue : null,
    comparison: COMPARISON_VALUES.includes(
      storedComparison as SiteNotificationComparison,
    )
      ? (storedComparison as SiteNotificationComparison)
      : "gte",
    frequency: frequency === "day" || frequency === "week" ? frequency : "now",
    method: method === "text" ? "text" : "email",
  };
}

function clearSiteNotificationFieldErrors(
  form: ReturnType<typeof Form.useForm<SiteNotificationFormValues>>[0],
) {
  if (typeof form.setFields === "function") {
    form.setFields([{ name: "percentValue", errors: [] }]);
  }
}

export function SiteNotificationPanel({
  siteId,
  messages,
  introClassName = "mb-3 text-sm leading-6 text-[var(--sm-text-secondary)]",
  onSaved,
}: SiteNotificationPanelProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const settingsCopy = getCommonMessages(locale).settings;
  const criteriaMessages = settingsCopy.watchList;
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<SiteNotificationFormValues>();
  const profileEmail = readTrimmedString(asRecord(auth.profile), "email");
  const [notificationRecord, setNotificationRecord] =
    React.useState<EntityRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const syncingFormRef = React.useRef(false);
  const fallbackValues = buildSiteNotificationFormValues(notificationRecord);
  const notificationEnabled =
    Form.useWatch("enabled", form) ?? fallbackValues.enabled;
  const criteriaType = Form.useWatch("type", form) ?? fallbackValues.type;

  const applyRecordToForm = React.useCallback(
    (record: EntityRecord | null) => {
      syncingFormRef.current = true;
      clearSiteNotificationFieldErrors(form);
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
      clearSiteNotificationFieldErrors(form);
      const currentFallback = buildSiteNotificationFormValues(notificationRecord);

      let type = "any";
      let value = 0;

      if (values.type === "percent") {
        if (
          typeof values.percentValue !== "number" ||
          !Number.isFinite(values.percentValue) ||
          values.percentValue <= 0
        ) {
          if (typeof form.setFields === "function") {
            form.setFields([
              { name: "percentValue", errors: [criteriaMessages.invalidNumber] },
            ]);
          }
          return;
        }
        type = `percent_${values.comparePercent ?? currentFallback.comparePercent}`;
        value = values.percentValue;
      }

      setSaving(true);
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        "/user/site-notification/set",
        {
          method: "POST",
          body: JSON.stringify({
            site: siteId,
            enabled: Boolean(values.enabled),
            type,
            frequency: values.frequency ?? currentFallback.frequency,
            method: values.method ?? currentFallback.method,
            value,
            ...(type !== "any"
              ? { comparison: values.comparison ?? currentFallback.comparison }
              : {}),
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
      if (
        typeof error === "object" &&
        error &&
        "errorFields" in error &&
        Array.isArray((error as { errorFields?: unknown[] }).errorFields)
      ) {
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
    return <Skeleton active paragraph={{ rows: 7 }} />;
  }

  const comparisonOptions: ComparisonOption[] = [
    { value: "lt", label: `< ${criteriaMessages.comparisonLt}` },
    { value: "lte", label: `≤ ${criteriaMessages.comparisonLte}` },
    { value: "eq", label: `= ${criteriaMessages.comparisonEq}` },
    { value: "gte", label: `≥ ${criteriaMessages.comparisonGte}` },
    { value: "gt", label: `> ${criteriaMessages.comparisonGt}` },
  ];

  const optionRowClass = (active: boolean) =>
    [
      "block rounded-[var(--sm-radius-md)] border px-3.5 py-3 text-sm text-[var(--sm-text)] transition",
      notificationEnabled && active
        ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)]"
        : "border-[var(--sm-border)] bg-[var(--sm-surface)]",
    ].join(" ");

  const percentActive = criteriaType === "percent";
  const percentInputDisabled = !notificationEnabled || !percentActive;
  const anySiteNewsLabel = messages.anySiteNews ?? criteriaMessages.anyPriceChange;
  const percentDropLabel =
    messages.percentDropLabel ?? criteriaMessages.belowPercentLabel;
  const comparedToItemLabel = messages.comparedToItem ?? criteriaMessages.ofItem;

  return (
    <div className="@container">
      <p className={introClassName}>{messages.intro}</p>

      <Form<SiteNotificationFormValues>
        form={form}
        layout="vertical"
        initialValues={fallbackValues}
        onValuesChange={() => {
          if (!syncingFormRef.current) {
            setDirty(true);
          }
        }}
      >
        <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4">
          <Form.Item name="enabled" valuePropName="checked" className="!mb-0">
            <Checkbox>
              <span className="font-semibold text-[var(--sm-text)]">
                {messages.enableSiteNotifications}
              </span>
            </Checkbox>
          </Form.Item>

          <hr className="my-4 border-0 border-t border-[var(--sm-border)]" />

          <div
            data-testid="site-watch-settings-body"
            aria-disabled={!notificationEnabled}
            className={[
              "space-y-5 transition",
              !notificationEnabled ? "cursor-not-allowed opacity-50" : "",
            ].join(" ")}
          >
            <div>
              <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {criteriaMessages.criteria}
              </h4>

              <Form.Item name="type" className="!mb-0">
                <Radio.Group
                  disabled={!notificationEnabled}
                  className="w-full"
                  onChange={(event) => {
                    const nextType =
                      typeof event === "string"
                        ? event
                        : ((
                            event as { target?: { value?: unknown } }
                          )?.target?.value as string | undefined);
                    if (nextType === "percent") {
                      form.setFieldsValue({ comparison: "gte" });
                    }
                  }}
                >
                  <div className="space-y-2.5">
                    <label
                      className={`flex items-center ${notificationEnabled ? "cursor-pointer" : "cursor-not-allowed"} ${optionRowClass(criteriaType === "any")}`}
                    >
                      <Radio value="any">{anySiteNewsLabel}</Radio>
                    </label>

                    <div className={optionRowClass(percentActive)}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                        <Radio value="percent">{percentDropLabel}</Radio>
                        {percentActive ? (
                          <Form.Item name="comparison" noStyle>
                            <Select
                              aria-label={criteriaMessages.alertWhen}
                              disabled={!notificationEnabled}
                              className="!w-[11rem]"
                              options={comparisonOptions}
                            />
                          </Form.Item>
                        ) : (
                          <Select
                            aria-hidden="true"
                            disabled
                            value="gte"
                            className="!w-[11rem]"
                            options={comparisonOptions}
                          />
                        )}
                        <Form.Item name="percentValue" noStyle>
                          <InputNumber
                            aria-label={`${percentDropLabel} (%)`}
                            min={0.01}
                            disabled={percentInputDisabled}
                            className="!w-[5.25rem]"
                          />
                        </Form.Item>
                        <span className="text-[var(--sm-text-secondary)]">%</span>
                        <span className="text-[var(--sm-text-secondary)]">
                          {comparedToItemLabel}
                        </span>
                        <Form.Item name="comparePercent" noStyle>
                          <Select
                            aria-label={`${criteriaMessages.compareLowest} / ${criteriaMessages.compareLast}`}
                            disabled={percentInputDisabled}
                            className="!w-[6.25rem]"
                            options={[
                              {
                                value: "lowest",
                                label: criteriaMessages.compareLowest,
                              },
                              {
                                value: "last",
                                label: criteriaMessages.compareLast,
                              },
                            ]}
                          />
                        </Form.Item>
                        {criteriaMessages.priceSuffix ? (
                          <span className="text-[var(--sm-text-secondary)]">
                            {criteriaMessages.priceSuffix}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Radio.Group>
              </Form.Item>
            </div>

            <div className="grid min-w-0 gap-3.5 @[28rem]:grid-cols-2">
              <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
                <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {messages.deliverFrequency}
                </h4>
                <Form.Item name="frequency" className="!mb-0">
                  <Radio.Group
                    disabled={!notificationEnabled}
                    className="grid gap-2"
                  >
                    <Radio value="now">
                      <span className="wrap-anywhere">{messages.frequencyNow}</span>
                    </Radio>
                    <Radio value="day">
                      <span className="wrap-anywhere">{messages.frequencyDay}</span>
                    </Radio>
                    <Radio value="week">
                      <span className="wrap-anywhere">{messages.frequencyWeek}</span>
                    </Radio>
                  </Radio.Group>
                </Form.Item>
              </div>

              <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
                <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {messages.notificationMethod}
                </h4>
                <Form.Item name="method" className="!mb-0">
                  <Radio.Group
                    disabled={!notificationEnabled}
                    className="grid gap-2"
                  >
                    <Radio value="email" className="!items-start">
                      <span className="wrap-anywhere">
                        {messages.email}
                        {profileEmail ? (
                          <span className="block text-xs text-[var(--sm-text-muted)]">
                            {profileEmail}
                          </span>
                        ) : null}
                      </span>
                    </Radio>
                  </Radio.Group>
                </Form.Item>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-[var(--sm-text-muted)]">
          <InfoCircleOutlined
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-[var(--sm-text-muted)]"
          />
          <span>
            {settingsCopy.globalOutAppNoticePrefix}
            <Link
              href="/user-panel#notification-preferences"
              className="font-semibold text-[var(--sm-link)] hover:underline"
            >
              {settingsCopy.globalOutAppNoticeLink}
            </Link>
            {settingsCopy.globalOutAppNoticeSuffix}
          </span>
        </p>

        {dirty ? (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              type="primary"
              loading={saving}
              onClick={() => void handleSave()}
              className="!rounded-[var(--sm-radius-md)] !px-5 !font-semibold !shadow-none"
            >
              {messages.save}
            </Button>
            <Button
              onClick={handleCancel}
              disabled={saving}
              className="!rounded-[var(--sm-radius-md)] !border-[var(--sm-border)] !bg-[var(--sm-surface)] !px-5 !font-semibold !text-[var(--sm-text)]"
            >
              {messages.cancel}
            </Button>
          </div>
        ) : null}
      </Form>
    </div>
  );
}
