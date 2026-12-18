"use client";

import {
  App as AntdApp,
  Button,
  Checkbox,
  Divider,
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
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import { readNumber } from "@/components/page/shared/entity-detail-format";

type PriceNotificationMessages = {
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
  deliverFrequency: string;
  frequencyNow: string;
  frequencyDay: string;
  frequencyWeek: string;
  notificationMethod: string;
  email: string;
  text: string;
  textUnavailable: string;
  save: string;
  cancel: string;
  alertSaved: string;
  alertLoadError: string;
  alertSaveError: string;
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
  comparison: "lte",
  frequency: "now",
  method: "email",
};

function asRecord(value: unknown): EntityRecord | null {
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function readTrimmedString(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readBooleanLike(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function readStringArray(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value.filter(
    (entry): entry is string =>
      typeof entry === "string" && entry.trim().length > 0,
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
  introClassName = "mb-4 text-sm text-slate-500",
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
  const notificationEnabled = Form.useWatch("enabled", form) ?? false;
  const criteriaType = Form.useWatch("type", form) ?? "any";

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

  const loadNotification = React.useEffectEvent(async () => {
    setLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        "/user/pricing-notification/get",
        {
          method: "POST",
          body: JSON.stringify({ item: itemId }),
        },
      );
      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyNotificationRecordToForm(record);
    } catch (error) {
      console.error(error);
      message.error(getBackendErrorMessage(error, messages.alertLoadError));
      setNotificationRecord(null);
      applyNotificationRecordToForm(null);
    } finally {
      setLoading(false);
    }
  });

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadNotification();
    }, 0);

    return () => window.clearTimeout(timeoutId);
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

  return (
    <div>
      <p className={introClassName}>{messages.notificationIntro}</p>
      <Form<NotificationFormValues>
        form={form}
        layout="vertical"
        initialValues={defaultNotificationFormValues}
        onValuesChange={() => {
          if (!syncingFormRef.current) {
            setDirty(true);
          }
        }}
      >
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          <div className="xl:min-w-[21rem] xl:flex-1">
            <Form.Item name="enabled" valuePropName="checked" className="!mb-4">
              <Checkbox>{messages.enablePriceNotifications}</Checkbox>
            </Form.Item>

            <Divider plain>{messages.criteria}</Divider>

            <Form.Item name="type" className="!mb-0">
              <Radio.Group
                disabled={!notificationEnabled}
                className="w-full"
                onChange={(event) => {
                  // Each criteria kind has a sensible default operator: cost
                  // compares the price (at-or-below is the historic deal
                  // alert), percent/dollar compare the discount (strictly
                  // greater is the historic behavior). User-driven changes
                  // only — loading a record never fires this. antd passes a
                  // change event; accept a raw value too (test harnesses).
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
                        : "lte",
                  });
                }}
              >
                <div className="space-y-3">
                  <label className="flex rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                    <Radio value="any">{messages.anyPriceChange}</Radio>
                  </label>

                  <div className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                    <div className="flex flex-wrap items-center gap-2">
                      <Radio value="percent">{messages.belowPercentLabel}</Radio>
                      <Form.Item name="percentValue" noStyle>
                        <InputNumber
                          aria-label={messages.belowPercentLabel}
                          min={0.01}
                          disabled={
                            !notificationEnabled || criteriaType !== "percent"
                          }
                          className="!w-[6.5rem]"
                        />
                      </Form.Item>
                      <span>% {messages.ofItem}</span>
                      <Form.Item name="comparePercent" noStyle>
                        <Select
                          aria-label={messages.compareLast}
                          disabled={
                            !notificationEnabled || criteriaType !== "percent"
                          }
                          className="!w-[7rem]"
                          options={[
                            { value: "last", label: messages.compareLast },
                            { value: "lowest", label: messages.compareLowest },
                          ]}
                        />
                      </Form.Item>
                      <span>{messages.priceSuffix}</span>
                    </div>
                  </div>

                  <div className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                    <div className="flex flex-wrap items-center gap-2">
                      <Radio value="dollar">{messages.belowDollarLabel}</Radio>
                      <span>$</span>
                      <Form.Item name="dollarValue" noStyle>
                        <InputNumber
                          aria-label={messages.belowDollarLabel}
                          min={0.01}
                          disabled={
                            !notificationEnabled || criteriaType !== "dollar"
                          }
                          className="!w-[6.5rem]"
                        />
                      </Form.Item>
                      <span>{messages.ofItem}</span>
                      <Form.Item name="compareDollar" noStyle>
                        <Select
                          aria-label={messages.compareLast}
                          disabled={
                            !notificationEnabled || criteriaType !== "dollar"
                          }
                          className="!w-[7rem]"
                          options={[
                            { value: "last", label: messages.compareLast },
                            { value: "lowest", label: messages.compareLowest },
                          ]}
                        />
                      </Form.Item>
                      <span>{messages.priceSuffix}</span>
                    </div>
                  </div>

                  <div className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                    <div className="flex flex-wrap items-center gap-2">
                      <Radio value="cost">{messages.exactPriceLabel}</Radio>
                      <span>$</span>
                      <Form.Item name="costValue" noStyle>
                        <InputNumber
                          aria-label={messages.exactPriceLabel}
                          min={0.01}
                          disabled={
                            !notificationEnabled || criteriaType !== "cost"
                          }
                          className="!w-[7rem]"
                        />
                      </Form.Item>
                    </div>
                  </div>
                </div>
              </Radio.Group>
            </Form.Item>

            {criteriaType !== "any" ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                <span>{messages.alertWhen}</span>
                <Form.Item name="comparison" noStyle>
                  <Select
                    aria-label={messages.alertWhen}
                    disabled={!notificationEnabled}
                    className="!w-[11rem]"
                    options={[
                      { value: "lte", label: messages.comparisonLte },
                      { value: "gte", label: messages.comparisonGte },
                      { value: "eq", label: messages.comparisonEq },
                      { value: "lt", label: messages.comparisonLt },
                      { value: "gt", label: messages.comparisonGt },
                    ]}
                  />
                </Form.Item>
              </div>
            ) : null}
          </div>

          <div className="grid flex-1 gap-6 md:grid-cols-2">
            <div>
              <Divider plain>{messages.deliverFrequency}</Divider>
              <Form.Item name="frequency" className="!mb-0">
                <Radio.Group disabled={!notificationEnabled} className="grid gap-3">
                  <Radio value="now">{messages.frequencyNow}</Radio>
                  <Radio value="day">{messages.frequencyDay}</Radio>
                  <Radio value="week">{messages.frequencyWeek}</Radio>
                </Radio.Group>
              </Form.Item>
            </div>

            <div>
              <Divider plain>{messages.notificationMethod}</Divider>
              <Form.Item name="method" className="!mb-0">
                <Radio.Group disabled={!notificationEnabled} className="grid gap-3">
                  <Radio value="email">
                    {messages.email}
                    {profileEmail ? ` (${profileEmail})` : ""}
                  </Radio>
                  <Radio value="text" disabled>
                    {messages.text}
                    {` (${messages.textUnavailable})`}
                  </Radio>
                </Radio.Group>
              </Form.Item>
            </div>
          </div>
        </div>

        {dirty ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              type="primary"
              loading={saving}
              onClick={() => void handleSaveNotification()}
              className="!rounded-full !bg-[#007c83] !px-5 !font-medium !shadow-none hover:!bg-[#0a6a71]"
            >
              {messages.save}
            </Button>
            <Button
              onClick={handleCancelNotification}
              className="!rounded-full !px-5 !font-medium"
            >
              {messages.cancel}
            </Button>
          </div>
        ) : null}
      </Form>
    </div>
  );
}
