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
import {
  readBooleanLike,
  readNumber,
  readStringArray,
  readTrimmedString,
} from "@/components/page/shared/entity-detail-format";
import type { NotificationDeliveryMessages } from "@/components/page/shared/notification-messages";

type PriceNotificationMessages = NotificationDeliveryMessages & {
  enablePriceNotifications: string;
  criteria: string;
  anyPriceChange: string;
  belowPercentLabel: string;
  belowDollarLabel: string;
  ofItem: string;
  priceSuffix: string;
  compareLast: string;
  compareLowest: string;
  alertWhen: string;
  comparisonLte: string;
  comparisonGte: string;
  comparisonEq: string;
  comparisonLt: string;
  comparisonGt: string;
  invalidNumber: string;
  notificationIntro: string;
};

type PriceNotificationPanelProps = {
  itemId: string;
  messages: PriceNotificationMessages;
  introClassName?: string;
  onSaved?: (record: EntityRecord | null) => void | Promise<void>;
};

type NotificationComparison = "lt" | "lte" | "eq" | "gt" | "gte";
type NotificationCriteriaType = "any" | "dollar" | "percent";

type NotificationFormValues = {
  enabled: boolean;
  type: NotificationCriteriaType;
  compareDollar: "lowest" | "last";
  comparePercent: "lowest" | "last";
  dollarValue: number | null;
  percentValue: number | null;
  comparison: NotificationComparison;
  frequency: "now" | "day" | "week";
  method: "email" | "text";
};

type ComparisonOption = { value: NotificationComparison; label: string };

const COMPARISON_VALUES: NotificationComparison[] = [
  "lt",
  "lte",
  "eq",
  "gt",
  "gte",
];

const defaultNotificationFormValues: NotificationFormValues = {
  enabled: false,
  type: "any",
  compareDollar: "lowest",
  comparePercent: "lowest",
  dollarValue: null,
  percentValue: null,
  comparison: "lt",
  frequency: "now",
  method: "email",
};

function buildNotificationFormValues(
  record: EntityRecord | null,
): NotificationFormValues {
  if (!record) {
    return defaultNotificationFormValues;
  }

  const criteriaType = readTrimmedString(record, "criteria_type") ?? "any";
  const isPercent = criteriaType.startsWith("percent_");
  const isDollar = criteriaType.startsWith("dollar_");
  const criteriaValue = readNumber(record.criteria_value);
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];
  const storedComparison = readTrimmedString(record, "comparison");

  return {
    enabled: readBooleanLike(record.enabled),
    type: isPercent ? "percent" : isDollar ? "dollar" : "any",
    compareDollar: criteriaType.endsWith("last") ? "last" : "lowest",
    comparePercent: criteriaType.endsWith("last") ? "last" : "lowest",
    dollarValue: isDollar ? criteriaValue : null,
    percentValue: isPercent ? criteriaValue : null,
    comparison: COMPARISON_VALUES.includes(
      storedComparison as NotificationComparison,
    )
      ? (storedComparison as NotificationComparison)
      : "lt",
    frequency:
      frequency === "day" || frequency === "week" || frequency === "now"
        ? frequency
        : "now",
    method: method === "text" ? "text" : "email",
  };
}

function clearNotificationFieldErrors(
  form: ReturnType<typeof Form.useForm<NotificationFormValues>>[0],
) {
  form.setFields([
    { name: "dollarValue", errors: [] },
    { name: "percentValue", errors: [] },
  ]);
}

function ThresholdCriteriaRow({
  value,
  label,
  valueFieldName,
  compareFieldName,
  unit,
  active,
  notificationEnabled,
  rowClassName,
  messages,
  comparisonOptions,
}: {
  value: "dollar" | "percent";
  label: string;
  valueFieldName: "dollarValue" | "percentValue";
  compareFieldName: "compareDollar" | "comparePercent";
  unit: "$" | "%";
  active: boolean;
  notificationEnabled: boolean;
  rowClassName: string;
  messages: PriceNotificationMessages;
  comparisonOptions: ComparisonOption[];
}) {
  const inputDisabled = !notificationEnabled || !active;

  return (
    <div className={rowClassName}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <Radio value={value}>{label}</Radio>
        {active ? (
          <Form.Item name="comparison" noStyle>
            <Select
              aria-label={messages.alertWhen}
              disabled={!notificationEnabled}
              className="!w-[11rem]"
              options={comparisonOptions}
            />
          </Form.Item>
        ) : (
          <Select
            aria-hidden="true"
            disabled
            value="lt"
            className="!w-[11rem]"
            options={comparisonOptions}
          />
        )}
        {unit === "$" ? (
          <span className="text-[var(--sm-text-secondary)]">$</span>
        ) : null}
        <Form.Item name={valueFieldName} noStyle>
          <InputNumber
            aria-label={`${label} (${unit})`}
            min={0.01}
            disabled={inputDisabled}
            className="!w-[5.25rem]"
          />
        </Form.Item>
        {unit === "%" ? (
          <span className="text-[var(--sm-text-secondary)]">%</span>
        ) : null}
        <span className="text-[var(--sm-text-secondary)]">{messages.ofItem}</span>
        <Form.Item name={compareFieldName} noStyle>
          <Select
            aria-label={`${messages.compareLowest} / ${messages.compareLast}`}
            disabled={inputDisabled}
            className="!w-[6.25rem]"
            options={[
              { value: "lowest", label: messages.compareLowest },
              { value: "last", label: messages.compareLast },
            ]}
          />
        </Form.Item>
        {messages.priceSuffix ? (
          <span className="text-[var(--sm-text-secondary)]">
            {messages.priceSuffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function PriceNotificationPanel({
  itemId,
  messages,
  introClassName = "mb-3 text-sm leading-6 text-[var(--sm-text-secondary)]",
  onSaved,
}: PriceNotificationPanelProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const settingsCopy = getCommonMessages(locale).settings;
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<NotificationFormValues>();
  const profileEmail = readTrimmedString(asRecord(auth.profile), "email");
  const [notificationRecord, setNotificationRecord] =
    React.useState<EntityRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const syncingFormRef = React.useRef(false);
  const fallbackValues = buildNotificationFormValues(notificationRecord);
  const notificationEnabled =
    Form.useWatch("enabled", form) ?? fallbackValues.enabled;
  const criteriaType = Form.useWatch("type", form) ?? fallbackValues.type;

  const applyNotificationRecordToForm = React.useCallback(
    (record: EntityRecord | null) => {
      syncingFormRef.current = true;
      clearNotificationFieldErrors(form);
      form.setFieldsValue(buildNotificationFormValues(record));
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
        "/user/pricing-notification/get",
        {
          method: "POST",
          body: JSON.stringify({ item: itemId }),
        },
      );
      if (requestId !== loadSeqRef.current) {
        return;
      }
      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyNotificationRecordToForm(record);
    } catch (error) {
      if (requestId !== loadSeqRef.current) {
        return;
      }
      console.error(error);
      message.error(getBackendErrorMessage(error, messages.alertLoadError));
      setNotificationRecord(null);
      applyNotificationRecordToForm(null);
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
  }, [itemId]);

  async function handleSaveNotification() {
    try {
      const values = await form.validateFields();
      clearNotificationFieldErrors(form);

      let type = "any";
      let value = 0;

      if (values.type === "dollar") {
        if (
          typeof values.dollarValue !== "number" ||
          !Number.isFinite(values.dollarValue) ||
          values.dollarValue <= 0
        ) {
          form.setFields([
            { name: "dollarValue", errors: [messages.invalidNumber] },
          ]);
          return;
        }
        type = `dollar_${values.compareDollar}`;
        value = values.dollarValue;
      } else if (values.type === "percent") {
        if (
          typeof values.percentValue !== "number" ||
          !Number.isFinite(values.percentValue) ||
          values.percentValue <= 0
        ) {
          form.setFields([
            { name: "percentValue", errors: [messages.invalidNumber] },
          ]);
          return;
        }
        type = `percent_${values.comparePercent}`;
        value = values.percentValue;
      }

      setSaving(true);
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        "/user/pricing-notification/set",
        {
          method: "POST",
          body: JSON.stringify({
            item: itemId,
            enabled: values.enabled,
            type,
            frequency: values.frequency,
            method: values.method,
            value,
            // comparison only applies to dollar/percent threshold rules
            ...(type !== "any" ? { comparison: values.comparison } : {}),
          }),
        },
      );

      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyNotificationRecordToForm(record);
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

  function handleCancelNotification() {
    applyNotificationRecordToForm(notificationRecord);
  }

  if (loading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const comparisonOptions: ComparisonOption[] = [
    { value: "lt", label: `< ${messages.comparisonLt}` },
    { value: "lte", label: `≤ ${messages.comparisonLte}` },
    { value: "eq", label: `= ${messages.comparisonEq}` },
    { value: "gte", label: `≥ ${messages.comparisonGte}` },
    { value: "gt", label: `> ${messages.comparisonGt}` },
  ];

  const optionRowClass = (active: boolean) =>
    [
      "block rounded-[var(--sm-radius-md)] border px-3.5 py-3 text-sm text-[var(--sm-text)] transition",
      notificationEnabled && active
        ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)]"
        : "border-[var(--sm-border)] bg-[var(--sm-surface)]",
    ].join(" ");

  return (
    <div className="@container">
      <p className={introClassName}>{messages.notificationIntro}</p>
      <Form<NotificationFormValues>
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
                {messages.enablePriceNotifications}
              </span>
            </Checkbox>
          </Form.Item>

          <hr className="my-4 border-0 border-t border-[var(--sm-border)]" />

          <div
            data-testid="price-watch-settings-body"
            aria-disabled={!notificationEnabled}
            className={[
              "space-y-5 transition",
              !notificationEnabled ? "cursor-not-allowed opacity-50" : "",
            ].join(" ")}
          >
            <div>
              <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {messages.criteria}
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
                    if (nextType === "dollar" || nextType === "percent") {
                      form.setFieldsValue({ comparison: "lt" });
                    }
                  }}
                >
                  <div className="space-y-2.5">
                    <label
                      className={`flex items-center ${notificationEnabled ? "cursor-pointer" : "cursor-not-allowed"} ${optionRowClass(criteriaType === "any")}`}
                    >
                      <Radio value="any">{messages.anyPriceChange}</Radio>
                    </label>

                    <ThresholdCriteriaRow
                      value="dollar"
                      label={messages.belowDollarLabel}
                      valueFieldName="dollarValue"
                      compareFieldName="compareDollar"
                      unit="$"
                      active={criteriaType === "dollar"}
                      notificationEnabled={notificationEnabled}
                      rowClassName={optionRowClass(criteriaType === "dollar")}
                      messages={messages}
                      comparisonOptions={comparisonOptions}
                    />

                    <ThresholdCriteriaRow
                      value="percent"
                      label={messages.belowPercentLabel}
                      valueFieldName="percentValue"
                      compareFieldName="comparePercent"
                      unit="%"
                      active={criteriaType === "percent"}
                      notificationEnabled={notificationEnabled}
                      rowClassName={optionRowClass(criteriaType === "percent")}
                      messages={messages}
                      comparisonOptions={comparisonOptions}
                    />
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
                    <Radio value="text" disabled className="!items-start">
                      <span className="wrap-anywhere">
                        {messages.text}
                        <span className="block text-xs text-[var(--sm-text-muted)]">
                          {messages.textUnavailable}
                        </span>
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
              onClick={() => void handleSaveNotification()}
              className="!rounded-[var(--sm-radius-md)] !px-5 !font-semibold !shadow-none"
            >
              {messages.save}
            </Button>
            <Button
              onClick={handleCancelNotification}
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
