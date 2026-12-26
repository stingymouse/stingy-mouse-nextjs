"use client";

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
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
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
  exactPriceLabel: string;
  targetPriceLabel?: string;
  belowPercentLabel: string;
  belowDollarLabel: string;
  ofItem: string;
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
type NotificationRuleKind = "cost" | "percent" | "dollar";

type NotificationFormValues = {
  enabled: boolean;
  type: "any" | "rule";
  ruleKind: NotificationRuleKind;
  compareBase: "last" | "lowest";
  thresholdValue: number | null;
  comparison: NotificationComparison;
  frequency: "now" | "day" | "week";
  method: "email" | "text";
};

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
  ruleKind: "cost",
  compareBase: "lowest",
  thresholdValue: null,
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
  const isCost = criteriaType === "cost";
  const isRule = isCost || isPercent || isDollar;
  const ruleKind: NotificationRuleKind = isPercent
    ? "percent"
    : isDollar
      ? "dollar"
      : "cost";
  const criteriaValue = readNumber(record.criteria_value);
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];
  const storedComparison = readTrimmedString(record, "comparison");

  return {
    enabled: readBooleanLike(record.enabled),
    type: isRule ? "rule" : "any",
    ruleKind,
    compareBase: criteriaType.endsWith("last") ? "last" : "lowest",
    thresholdValue: isRule ? criteriaValue : null,
    // Preserve historical operator semantics for legacy rows (comparison null):
    // cost fired at-or-below, percent/dollar fired strictly above.
    comparison: COMPARISON_VALUES.includes(
      storedComparison as NotificationComparison,
    )
      ? (storedComparison as NotificationComparison)
      : isPercent || isDollar
        ? "gt"
        : isCost
          ? "lte"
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
  form.setFields([{ name: "thresholdValue", errors: [] }]);
}

export function PriceNotificationPanel({
  itemId,
  messages,
  introClassName = "mb-4 text-sm leading-6 text-[var(--sm-text-secondary)]",
  onSaved,
}: PriceNotificationPanelProps) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<NotificationFormValues>();
  const profileEmail = readTrimmedString(asRecord(auth.profile), "email");
  const [notificationRecord, setNotificationRecord] =
    React.useState<EntityRecord | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const syncingFormRef = React.useRef(false);
  const fallbackValues = buildNotificationFormValues(notificationRecord);
  const notificationEnabled =
    Form.useWatch("enabled", form) ?? fallbackValues.enabled;
  const criteriaType = Form.useWatch("type", form) ?? fallbackValues.type;
  const ruleKind = Form.useWatch("ruleKind", form) ?? fallbackValues.ruleKind;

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

      if (values.type === "rule") {
        if (
          typeof values.thresholdValue !== "number" ||
          !Number.isFinite(values.thresholdValue) ||
          values.thresholdValue <= 0
        ) {
          form.setFields([
            { name: "thresholdValue", errors: [messages.invalidNumber] },
          ]);
          return;
        }
        value = values.thresholdValue;
        type =
          values.ruleKind === "cost"
            ? "cost"
            : `${values.ruleKind}_${values.compareBase}`;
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
            // comparison only applies to threshold rules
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

  const comparisonOptions: Array<{
    value: NotificationComparison;
    label: string;
  }> = [
    { value: "lt", label: `< ${messages.comparisonLt}` },
    { value: "lte", label: `≤ ${messages.comparisonLte}` },
    { value: "eq", label: `= ${messages.comparisonEq}` },
    { value: "gte", label: `≥ ${messages.comparisonGte}` },
    { value: "gt", label: `> ${messages.comparisonGt}` },
  ];

  const ruleKindOptions: Array<{
    value: NotificationRuleKind;
    label: string;
  }> = [
    { value: "cost", label: messages.targetPriceLabel ?? "Price ($)" },
    { value: "percent", label: messages.belowPercentLabel },
    { value: "dollar", label: messages.belowDollarLabel },
  ];

  const optionRowClass = (active: boolean) =>
    [
      "block rounded-[var(--sm-radius-md)] border px-3.5 py-3 text-sm text-[var(--sm-text)] transition",
      notificationEnabled && active
        ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)]"
        : "border-[var(--sm-border)] bg-[var(--sm-surface)]",
      !notificationEnabled ? "cursor-not-allowed opacity-55" : "",
    ].join(" ");

  const sectionCardClass = [
    "min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 transition",
    !notificationEnabled ? "cursor-not-allowed opacity-55" : "",
  ].join(" ");

  const thresholdDisabled = !notificationEnabled || criteriaType !== "rule";
  const isDropMetric = ruleKind === "percent" || ruleKind === "dollar";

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
        <div className="mb-4 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5">
          <Form.Item name="enabled" valuePropName="checked" className="!mb-0">
            <Checkbox>{messages.enablePriceNotifications}</Checkbox>
          </Form.Item>
        </div>

        <div
          aria-disabled={!notificationEnabled}
          className="flex flex-col gap-5 @[54rem]:flex-row @[54rem]:items-start"
        >
          <div className="min-w-0 @[54rem]:flex-[1.2]">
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
                  if (nextType === "rule") {
                    const currentKind = form.getFieldValue("ruleKind") ?? "cost";
                    form.setFieldsValue({
                      comparison: currentKind === "cost" ? "lt" : "gte",
                    });
                  }
                }}
              >
                <div className="space-y-2.5">
                  <label
                    className={`flex items-center ${notificationEnabled ? "cursor-pointer" : "cursor-not-allowed"} ${optionRowClass(criteriaType === "any")}`}
                  >
                    <Radio value="any">{messages.anyPriceChange}</Radio>
                  </label>

                  <div className={optionRowClass(criteriaType === "rule")}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                      <Radio value="rule">{messages.exactPriceLabel}</Radio>
                      <Form.Item name="ruleKind" noStyle>
                        <Select
                          aria-label={messages.criteria}
                          disabled={thresholdDisabled}
                          className="!w-[7.25rem]"
                          options={ruleKindOptions}
                          onChange={(nextKind: NotificationRuleKind) => {
                            form.setFieldsValue({
                              comparison: nextKind === "cost" ? "lt" : "gte",
                            });
                          }}
                        />
                      </Form.Item>
                      <Form.Item name="comparison" noStyle>
                        <Select
                          aria-label={messages.alertWhen}
                          disabled={thresholdDisabled}
                          className="!w-[10.25rem]"
                          options={comparisonOptions}
                        />
                      </Form.Item>
                      {ruleKind !== "percent" ? (
                        <span className="text-[var(--sm-text-secondary)]">$</span>
                      ) : null}
                      <Form.Item name="thresholdValue" noStyle>
                        <InputNumber
                          aria-label={messages.exactPriceLabel}
                          min={0.01}
                          disabled={thresholdDisabled}
                          className="!w-[5.5rem]"
                        />
                      </Form.Item>
                      {ruleKind === "percent" ? (
                        <span className="text-[var(--sm-text-secondary)]">%</span>
                      ) : null}
                      {isDropMetric ? (
                        <>
                          <span className="text-[var(--sm-text-secondary)]">
                            {messages.ofItem}
                          </span>
                          <Form.Item name="compareBase" noStyle>
                            <Select
                              aria-label={messages.compareLast}
                              disabled={thresholdDisabled}
                              className="!w-[6.25rem]"
                              options={[
                                { value: "lowest", label: messages.compareLowest },
                                { value: "last", label: messages.compareLast },
                              ]}
                            />
                          </Form.Item>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Radio.Group>
            </Form.Item>
          </div>

          <div className="grid min-w-0 gap-3.5 @[28rem]:grid-cols-2 @[54rem]:flex-1">
            <div className={sectionCardClass}>
              <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {messages.deliverFrequency}
              </h4>
              <Form.Item name="frequency" className="!mb-0">
                <Radio.Group
                  disabled={!notificationEnabled}
                  className="grid gap-2.5"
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

            <div className={sectionCardClass}>
              <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {messages.notificationMethod}
              </h4>
              <Form.Item name="method" className="!mb-0">
                <Radio.Group
                  disabled={!notificationEnabled}
                  className="grid gap-2.5"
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

        {dirty ? (
          <div className="mt-5 flex flex-wrap gap-2.5">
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
