"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type WatchItemManagementPanelProps = {
  item: EntityRecord;
  itemId: string;
  activeSubTab?: string | null;
  locale: SupportedLocale;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  formatDate: (
    value: unknown,
    locale: SupportedLocale,
    options?: Intl.DateTimeFormatOptions,
  ) => string | null;
};

type NotificationFormValues = {
  enabled: boolean;
  type: "any" | "percent" | "dollar" | "cost";
  comparePercent: "last" | "lowest";
  compareDollar: "last" | "lowest";
  percentValue: number | null;
  dollarValue: number | null;
  costValue: number | null;
  frequency: "now" | "day" | "week";
  method: "email" | "text";
};

const defaultNotificationFormValues: NotificationFormValues = {
  enabled: false,
  type: "any",
  comparePercent: "last",
  compareDollar: "last",
  percentValue: null,
  dollarValue: null,
  costValue: null,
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

  return value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

function buildNotificationFormValues(record: EntityRecord | null): NotificationFormValues {
  if (!record) {
    return defaultNotificationFormValues;
  }

  const criteriaType = readTrimmedString(record, "criteria_type") ?? "any";
  const criteriaValue = readNumber(record.criteria_value);
  const frequency = readTrimmedString(record, "frequency");
  const method = readStringArray(record, "method")[0];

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
    frequency:
      frequency === "day" || frequency === "week" || frequency === "now"
        ? frequency
        : "now",
    method: method === "text" ? "text" : "email",
  };
}

function clearNotificationFieldErrors(form: ReturnType<typeof Form.useForm<NotificationFormValues>>[0]) {
  form.setFields([
    { name: "percentValue", errors: [] },
    { name: "dollarValue", errors: [] },
    { name: "costValue", errors: [] },
  ]);
}

function resolveLatestNews(overview: EntityRecord | null) {
  const news = overview?.News;
  if (!Array.isArray(news) || news.length === 0) {
    return null;
  }

  return asRecord(news[0]);
}

function readLatestNewsTotal(news: EntityRecord | null) {
  if (!news) {
    return null;
  }

  const price = readNumber(news.price) ?? 0;
  const shipping = readNumber(news.shipping) ?? 0;
  const incentive = readNumber(news.incentive_amount) ?? 0;
  return price + shipping - incentive;
}

export function WatchItemManagementPanel({
  item,
  itemId,
  activeSubTab,
  locale,
  settingsMessages,
  formatDate,
}: WatchItemManagementPanelProps) {
  const router = useRouter();
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<NotificationFormValues>();
  const watchListMessages = settingsMessages.watchList;
  const profileEmail = readTrimmedString(asRecord(auth.profile), "email");
  const resolvedSubTab = activeSubTab === "notification" ? "notification" : "overview";
  const itemImage = resolveEntityImage(item);
  const itemTitle = resolveEntityTitle(item, "Selected item");
  const itemDate = formatDate(resolveEntityDate(item), locale);
  const [overview, setOverview] = React.useState<EntityRecord | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(false);
  const [notificationRecord, setNotificationRecord] = React.useState<EntityRecord | null>(null);
  const [notificationLoading, setNotificationLoading] = React.useState(false);
  const [notificationSaving, setNotificationSaving] = React.useState(false);
  const [removingWatch, setRemovingWatch] = React.useState(false);
  const [notificationDirty, setNotificationDirty] = React.useState(false);
  const syncingFormRef = React.useRef(false);
  const notificationEnabled = Form.useWatch("enabled", form) ?? false;
  const criteriaType = Form.useWatch("type", form) ?? "any";

  const applyNotificationRecordToForm = React.useCallback(
    (record: EntityRecord | null) => {
      syncingFormRef.current = true;
      clearNotificationFieldErrors(form);
      form.setFieldsValue(buildNotificationFormValues(record));
      setNotificationDirty(false);
      Promise.resolve().then(() => {
        syncingFormRef.current = false;
      });
    },
    [form],
  );

  const loadOverview = React.useEffectEvent(async () => {
    setOverviewLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        `/item/overview/${encodeURIComponent(itemId)}`,
      );
      setOverview(unwrapBackendData(response));
    } catch (error) {
      console.error(error);
      message.error(watchListMessages.overviewLoadError);
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  });

  const loadNotification = React.useEffectEvent(async () => {
    setNotificationLoading(true);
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
      message.error(getBackendErrorMessage(error, watchListMessages.alertLoadError));
      setNotificationRecord(null);
      applyNotificationRecordToForm(null);
    } finally {
      setNotificationLoading(false);
    }
  });

  React.useEffect(() => {
    if (resolvedSubTab !== "overview") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void loadOverview();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [itemId, resolvedSubTab]);

  React.useEffect(() => {
    if (resolvedSubTab !== "notification") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void loadNotification();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [itemId, resolvedSubTab]);

  const latestNews = resolveLatestNews(overview);
  const latestNewsSite = asRecord(latestNews?.Site);
  const overviewBrand = asRecord(overview?.Brand);
  const overviewFamily = asRecord(overview?.Item_family);
  const latestNewsTotal = readLatestNewsTotal(latestNews);

  async function handleSaveNotification() {
    try {
      const values = await form.validateFields();
      clearNotificationFieldErrors(form);

      let type = "any";
      let value = 0;

      if (values.type === "percent") {
        if (typeof values.percentValue !== "number" || !Number.isFinite(values.percentValue) || values.percentValue <= 0) {
          form.setFields([{ name: "percentValue", errors: [watchListMessages.invalidNumber] }]);
          return;
        }
        type = `percent_${values.comparePercent}`;
        value = values.percentValue;
      } else if (values.type === "dollar") {
        if (typeof values.dollarValue !== "number" || !Number.isFinite(values.dollarValue) || values.dollarValue <= 0) {
          form.setFields([{ name: "dollarValue", errors: [watchListMessages.invalidNumber] }]);
          return;
        }
        type = `dollar_${values.compareDollar}`;
        value = values.dollarValue;
      } else if (values.type === "cost") {
        if (typeof values.costValue !== "number" || !Number.isFinite(values.costValue) || values.costValue <= 0) {
          form.setFields([{ name: "costValue", errors: [watchListMessages.invalidNumber] }]);
          return;
        }
        type = "cost";
        value = values.costValue;
      }

      setNotificationSaving(true);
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
          }),
        },
      );

      const record = unwrapBackendData(response);
      setNotificationRecord(record);
      applyNotificationRecordToForm(record);
      message.success(watchListMessages.alertSaved);
      await auth.refreshProfile().catch(() => undefined);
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
      message.error(getBackendErrorMessage(error, watchListMessages.alertSaveError));
    } finally {
      setNotificationSaving(false);
    }
  }

  function handleCancelNotification() {
    applyNotificationRecordToForm(notificationRecord);
  }

  async function handleUnwatch() {
    setRemovingWatch(true);
    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: itemId,
          type: "item",
          enabled: false,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      message.success(watchListMessages.unwatchSuccess);
      window.location.assign("/settings/item");
    } catch (error) {
      console.error(error);
      message.error(getBackendErrorMessage(error, watchListMessages.unwatchError));
      setRemovingWatch(false);
    }
  }

  function openItemTab(nextTab: "overview" | "notification") {
    router.replace(`/settings/item/${encodeURIComponent(itemId)}/${nextTab}`);
  }

  return (
    <div className="rounded-[1.35rem] border border-[#cfeeee] bg-[linear-gradient(180deg,#f6ffff,#edf7fb)] p-5 shadow-[0_18px_44px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#dff5f4]">
            {itemImage ? (
              <Image
                src={itemImage}
                alt={itemTitle}
                width={96}
                height={96}
                className="h-full w-full object-cover"
                unoptimized
              />
            ) : (
              <span className="px-3 text-center text-xs uppercase tracking-[0.18em] text-slate-400">
                {watchListMessages.noImage}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/80 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#007c83] shadow-sm">
                {watchListMessages.selected}
              </span>
              <span className="rounded-full bg-[#e5f6f6] px-3 py-1 text-[0.72rem] font-medium text-slate-600">
                {resolvedSubTab === "notification"
                  ? watchListMessages.notification
                  : watchListMessages.overview}
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">{itemTitle}</h3>
            {itemDate ? <p className="mt-2 text-sm text-slate-500">{itemDate}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <AppButtonLink href={`/item-detail/${encodeURIComponent(itemId)}`}>
                {settingsMessages.itemCta}
              </AppButtonLink>
              <Button
                danger
                loading={removingWatch}
                onClick={() => void handleUnwatch()}
                className="!rounded-full !border-[#f3b3bf] !px-4 !font-medium"
              >
                {watchListMessages.unwatch}
              </Button>
            </div>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-[#cfeeee] bg-white/80 p-1">
          <button
            type="button"
            onClick={() => openItemTab("overview")}
            className={[
              "rounded-full px-4 py-2 text-sm font-medium transition",
              resolvedSubTab === "overview"
                ? "bg-[#007c83] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900",
            ].join(" ")}
          >
            {watchListMessages.overview}
          </button>
          <button
            type="button"
            onClick={() => openItemTab("notification")}
            className={[
              "rounded-full px-4 py-2 text-sm font-medium transition",
              resolvedSubTab === "notification"
                ? "bg-[#007c83] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900",
            ].join(" ")}
          >
            {watchListMessages.notification}
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-[1.1rem] border border-white/80 bg-white/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
        {resolvedSubTab === "overview" ? (
          overviewLoading ? (
            <Skeleton active paragraph={{ rows: 5 }} />
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="rounded-[1rem] border border-slate-100 bg-[#fbfefe] p-4">
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {watchListMessages.lastPriceUpdate}
                </h4>
                {latestNews ? (
                  <div className="mt-4 space-y-2 text-sm text-slate-700">
                    {latestNewsTotal !== null ? (
                      <p className="text-lg font-semibold text-[#007c83]">
                        {formatPrice(latestNewsTotal) ?? latestNewsTotal.toString()}
                      </p>
                    ) : null}
                    {latestNewsSite ? (
                      <p>
                        <span className="font-medium text-slate-900">{watchListMessages.from}: </span>
                        <Link
                          href={`/site-detail/${encodeURIComponent(resolveEntityId(latestNewsSite, ""))}`}
                          className="text-[#007c83] hover:text-[#0a3940]"
                        >
                          {resolveEntityTitle(latestNewsSite, watchListMessages.from)}
                        </Link>
                      </p>
                    ) : null}
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.posted}: </span>
                      {formatDate(readTrimmedString(latestNews, "created_at"), locale) ?? settingsMessages.unknownDate}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">{watchListMessages.overviewEmpty}</p>
                )}
              </div>

              <div className="rounded-[1rem] border border-slate-100 bg-[#fbfefe] p-4 text-sm text-slate-700">
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {watchListMessages.manage}
                </h4>
                <div className="mt-4 space-y-3">
                  {overviewBrand ? (
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.brand}: </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}`}
                        className="text-[#007c83] hover:text-[#0a3940]"
                      >
                        {resolveEntityTitle(overviewBrand, watchListMessages.brand)}
                      </Link>
                    </p>
                  ) : null}
                  {overviewFamily && overviewBrand ? (
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.family}: </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}/family/${encodeURIComponent(resolveEntityId(overviewFamily, ""))}`}
                        className="text-[#007c83] hover:text-[#0a3940]"
                      >
                        {resolveEntityTitle(overviewFamily, watchListMessages.family)}
                      </Link>
                    </p>
                  ) : null}
                  <p className="text-slate-500">{watchListMessages.notificationIntro}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <AppButtonLink href={`/settings/item/${encodeURIComponent(itemId)}/notification`}>
                      {watchListMessages.notification}
                    </AppButtonLink>
                    <AppButtonLink href={`/item-detail/${encodeURIComponent(itemId)}`}>
                      {settingsMessages.itemCta}
                    </AppButtonLink>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : notificationLoading ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : (
          <div>
            <p className="mb-4 text-sm text-slate-500">{watchListMessages.notificationIntro}</p>
            <Form<NotificationFormValues>
              form={form}
              layout="vertical"
              initialValues={defaultNotificationFormValues}
              onValuesChange={() => {
                if (!syncingFormRef.current) {
                  setNotificationDirty(true);
                }
              }}
            >
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
                <div className="xl:min-w-[21rem] xl:flex-1">
                  <Form.Item name="enabled" valuePropName="checked" className="!mb-4">
                    <Checkbox>{watchListMessages.enablePriceNotifications}</Checkbox>
                  </Form.Item>

                  <Divider plain>
                    {watchListMessages.criteria}
                  </Divider>

                  <Form.Item name="type" className="!mb-0">
                    <Radio.Group disabled={!notificationEnabled} className="w-full">
                      <div className="space-y-3">
                        <label className="flex rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                          <Radio value="any">{watchListMessages.anyPriceChange}</Radio>
                        </label>

                        <label className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                          <div className="flex flex-wrap items-center gap-2">
                            <Radio value="percent">{watchListMessages.belowPercentLabel}</Radio>
                            <Form.Item name="percentValue" noStyle>
                              <InputNumber
                                min={0.01}
                                disabled={!notificationEnabled || criteriaType !== "percent"}
                                className="!w-[6.5rem]"
                              />
                            </Form.Item>
                            <span>% {watchListMessages.ofItem}</span>
                            <Form.Item name="comparePercent" noStyle>
                              <Select
                                disabled={!notificationEnabled || criteriaType !== "percent"}
                                className="!w-[7rem]"
                                options={[
                                  { value: "last", label: watchListMessages.compareLast },
                                  { value: "lowest", label: watchListMessages.compareLowest },
                                ]}
                              />
                            </Form.Item>
                            <span>{watchListMessages.priceSuffix}</span>
                          </div>
                        </label>

                        <label className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                          <div className="flex flex-wrap items-center gap-2">
                            <Radio value="dollar">{watchListMessages.belowDollarLabel}</Radio>
                            <span>$</span>
                            <Form.Item name="dollarValue" noStyle>
                              <InputNumber
                                min={0.01}
                                disabled={!notificationEnabled || criteriaType !== "dollar"}
                                className="!w-[6.5rem]"
                              />
                            </Form.Item>
                            <span>{watchListMessages.ofItem}</span>
                            <Form.Item name="compareDollar" noStyle>
                              <Select
                                disabled={!notificationEnabled || criteriaType !== "dollar"}
                                className="!w-[7rem]"
                                options={[
                                  { value: "last", label: watchListMessages.compareLast },
                                  { value: "lowest", label: watchListMessages.compareLowest },
                                ]}
                              />
                            </Form.Item>
                            <span>{watchListMessages.priceSuffix}</span>
                          </div>
                        </label>

                        <label className="block rounded-2xl border border-slate-100 bg-[#fbfefe] px-4 py-3 text-sm text-slate-700">
                          <div className="flex flex-wrap items-center gap-2">
                            <Radio value="cost">{watchListMessages.exactPriceLabel}</Radio>
                            <span>$</span>
                            <Form.Item name="costValue" noStyle>
                              <InputNumber
                                min={0.01}
                                disabled={!notificationEnabled || criteriaType !== "cost"}
                                className="!w-[7rem]"
                              />
                            </Form.Item>
                          </div>
                        </label>
                      </div>
                    </Radio.Group>
                  </Form.Item>
                </div>

                <div className="grid flex-1 gap-6 md:grid-cols-2">
                  <div>
                    <Divider plain>
                      {watchListMessages.deliverFrequency}
                    </Divider>
                    <Form.Item name="frequency" className="!mb-0">
                      <Radio.Group disabled={!notificationEnabled} className="grid gap-3">
                        <Radio value="now">{watchListMessages.frequencyNow}</Radio>
                        <Radio value="day">{watchListMessages.frequencyDay}</Radio>
                        <Radio value="week">{watchListMessages.frequencyWeek}</Radio>
                      </Radio.Group>
                    </Form.Item>
                  </div>

                  <div>
                    <Divider plain>
                      {watchListMessages.notificationMethod}
                    </Divider>
                    <Form.Item name="method" className="!mb-0">
                      <Radio.Group disabled={!notificationEnabled} className="grid gap-3">
                        <Radio value="email">
                          {watchListMessages.email}
                          {profileEmail ? ` (${profileEmail})` : ""}
                        </Radio>
                        <Radio value="text" disabled>
                          {watchListMessages.text}
                          {` (${watchListMessages.textUnavailable})`}
                        </Radio>
                      </Radio.Group>
                    </Form.Item>
                  </div>
                </div>
              </div>

              {notificationDirty ? (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    type="primary"
                    loading={notificationSaving}
                    onClick={() => void handleSaveNotification()}
                    className="!rounded-full !bg-[#007c83] !px-5 !font-medium !shadow-none hover:!bg-[#0a6a71]"
                  >
                    {watchListMessages.save}
                  </Button>
                  <Button
                    onClick={handleCancelNotification}
                    className="!rounded-full !px-5 !font-medium"
                  >
                    {watchListMessages.cancel}
                  </Button>
                </div>
              ) : null}
            </Form>
          </div>
        )}
      </div>
    </div>
  );
}
