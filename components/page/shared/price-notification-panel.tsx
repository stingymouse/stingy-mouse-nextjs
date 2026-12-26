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
  belowPercentLabel: string;
  belowDollarLabel: string;
  exactPriceLabel: string;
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

type NotificationFormValues = {
  enabled: boolean;
  type: "any" | "percent" | "dollar" | "cost";
  comparePercent: "last" | "lowest";
  compareDollar: "last" | "lowest";
  percentValue: number | null;
  dollarValue: number | null;
  costValue: number | null;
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
  comparePercent: "last",
  compareDollar: "last",
  percentValue: null,
  dollarValue: null,
  costValue: null,
  comparison: "lt",
  frequency: "now",
  method: "email",
};

type ComparisonOption = { value: NotificationComparison; label: string };

function ComparisonOperatorSelect({
  ariaLabel,
  disabled,
  options,
}: {
  ariaLabel: string;
  disabled: boolean;
  options: ComparisonOption[];
}) {
  return (
    <Form.Item name="comparison" noStyle>
      <Select
        aria-label={ariaLabel}
        disabled={disabled}
        className="!w-[10.25rem]"
        options={options}
      />
    </Form.Item>
  );
}

function DiscountCriteriaRow({
  value,
  label,
  valueFieldName,
  compareFieldName,
  prefix,
  suffix,
  active,
  notificationEnabled,
  rowClassName,
  messages,
  comparisonOptions,
}: {
  value: "percent" | "dollar";
  label: string;
  valueFieldName: "percentValue" | "dollarValue";
  compareFieldName: "comparePercent" | "compareDollar";
  prefix?: string;
  suffix?: string;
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
          <ComparisonOperatorSelect
            ariaLabel={messages.alertWhen}
            disabled={!notificationEnabled}
            options={comparisonOptions}
          />
        ) : null}
        {prefix ? (
          <span className="text-[var(--sm-text-secondary)]">{prefix}</span>
        ) : null}
        <Form.Item name={valueFieldName} noStyle>
          <InputNumber
            aria-label={label}
            min={0.01}
            disabled={inputDisabled}
            className="!w-[5.25rem]"
          />
        </Form.Item>
        <span className="text-[var(--sm-text-secondary)]">
          {suffix ? `${suffix} ` : ""}
          {messages.ofItem}
        </span>
        <Form.Item name={compareFieldName} noStyle>
          <Select
            aria-label={messages.compareLast}
            disabled={inputDisabled}
            className="!w-[6.25rem]"
            options={[
              { value: "last", label: messages.compareLast },
              { value: "lowest", label: messages.compareLowest },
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

function buildNotificationFormValues(
  record: EntityRecord | null,
): NotificationFormValues {
  if (!record) {
    return defaultNotificationFormValues;
  }

  const criteriaType = readTrimmedString(record, "criteria_type") ?? "any";
  const criteriaValue = readNumber(record.criteria_value);
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];
  const storedComparison = readTrimmedString(record, "comparison");
  const isDiscountCriteria =
    criteriaType.startsWith("percent_") || criteriaType.startsWith("dollar_");

  return {
    enabled: readBooleanLike(record.enabled),
    type: criteriaType.startsWith("percent_")
      ? "percent"
      : criteriaType.startsWith("dollar_")
        ? "dollar"
        : criteriaType === "cost"
          ? "cost"
          : "any",
    comparePercent: criteriaType.endsWith("lowest") ? "lowest" : "last",
    compareDollar: criteriaType.endsWith("lowest") ? "lowest" : "last",
    percentValue: criteriaType.startsWith("percent_") ? criteriaValue : null,
    dollarValue: criteriaType.startsWith("dollar_") ? criteriaValue : null,
    costValue: criteriaType === "cost" ? criteriaValue : null,
    // Legacy rows (comparison null) keep their historical operator: cost
    // fired below-or-equal, discount alerts fired strictly greater.
    comparison: COMPARISON_VALUES.includes(
      storedComparison as NotificationComparison,
    )
      ? (storedComparison as NotificationComparison)
      : isDiscountCriteria
        ? "gt"
        : "lte",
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
    { name: "percentValue", errors: [] },
    { name: "dollarValue", errors: [] },
    { name: "costValue", errors: [] },
  ]);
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
  const notificationEnabled =
    Form.useWatch("enabled", form) ??
    buildNotificationFormValues(notificationRecord).enabled;
  const criteriaType =
    Form.useWatch("type", form) ??
    buildNotificationFormValues(notificationRecord).type;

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

      if (values.type === "percent") {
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
      } else if (values.type === "dollar") {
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
      } else if (values.type === "cost") {
        if (
          typeof values.costValue !== "number" ||
          !Number.isFinite(values.costValue) ||
          values.costValue <= 0
        ) {
          form.setFields([
            { name: "costValue", errors: [messages.invalidNumber] },
          ]);
          return;
        }
        type = "cost";
        value = values.costValue;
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
            // comparison only matters for threshold criteria; 'any' ignores it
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
      !notificationEnabled ? "cursor-not-allowed opacity-55" : "",
    ].join(" ");

  const sectionCardClass = [
    "min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 transition",
    !notificationEnabled ? "cursor-not-allowed opacity-55" : "",
  ].join(" ");

  return (
    <div className="@container">
      <p className={introClassName}>{messages.notificationIntro}</p>
      <Form<NotificationFormValues>
        form={form}
        layout="vertical"
        initialValues={buildNotificationFormValues(notificationRecord)}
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
                  // Each criteria kind picks a natural default operator when
                  // selected by the user: exact item price defaults to `<`
                  // (less than), while percent/dollar drops default to `>`
                  // (greater than). Loading existing records never fires this.
                  const nextType =
                    typeof event === "string"
                      ? event
                      : ((
                          event as { target?: { value?: unknown } }
                        )?.target?.value as string | undefined);
                  if (
                    nextType !== "any" &&
                    nextType !== "percent" &&
                    nextType !== "dollar" &&
                    nextType !== "cost"
                  ) {
                    return;
                  }
                  form.setFieldsValue({
                    comparison:
                      nextType === "percent" || nextType === "dollar"
                        ? "gt"
                        : "lt",
                  });
                }}
              >
                <div className="space-y-2.5">
                  <label
                    className={`flex items-center ${notificationEnabled ? "cursor-pointer" : "cursor-not-allowed"} ${optionRowClass(criteriaType === "any")}`}
                  >
                    <Radio value="any">{messages.anyPriceChange}</Radio>
                  </label>

                  <DiscountCriteriaRow
                    value="percent"
                    label={messages.belowPercentLabel}
                    valueFieldName="percentValue"
                    compareFieldName="comparePercent"
                    suffix="%"
                    active={criteriaType === "percent"}
                    notificationEnabled={notificationEnabled}
                    rowClassName={optionRowClass(criteriaType === "percent")}
                    messages={messages}
                    comparisonOptions={comparisonOptions}
                  />

                  <DiscountCriteriaRow
                    value="dollar"
                    label={messages.belowDollarLabel}
                    valueFieldName="dollarValue"
                    compareFieldName="compareDollar"
                    prefix="$"
                    active={criteriaType === "dollar"}
                    notificationEnabled={notificationEnabled}
                    rowClassName={optionRowClass(criteriaType === "dollar")}
                    messages={messages}
                    comparisonOptions={comparisonOptions}
                  />

                  <div className={optionRowClass(criteriaType === "cost")}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                      <Radio value="cost">{messages.exactPriceLabel}</Radio>
                      {criteriaType === "cost" ? (
                        <ComparisonOperatorSelect
                          ariaLabel={messages.alertWhen}
                          disabled={!notificationEnabled}
                          options={comparisonOptions}
                        />
                      ) : null}
                      <span className="text-[var(--sm-text-secondary)]">$</span>
                      <Form.Item name="costValue" noStyle>
                        <InputNumber
                          aria-label={messages.exactPriceLabel}
                          min={0.01}
                          disabled={
                            !notificationEnabled || criteriaType !== "cost"
                          }
                          className="!w-[6.25rem]"
                        />
                      </Form.Item>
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
                <Radio.Group disabled={!notificationEnabled} className="grid gap-2.5">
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
                <Radio.Group disabled={!notificationEnabled} className="grid gap-2.5">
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
