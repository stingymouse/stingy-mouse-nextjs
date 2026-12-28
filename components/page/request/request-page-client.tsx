"use client";

import Link from "next/link";
import { App as AntdApp, Button, Form, Input, Select, Table } from "antd";
import React from "react";

import { AppEmpty } from "@/components/page/shared/app-empty";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorErrorAlert,
  SaveEditorSteps,
  SaveEditorSurface,
  SaveEditorTitleWithType,
} from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  isFormFieldsValid,
  useEntityFormSubmit,
} from "@/lib/entity-form-submit";
import {
  getRequestTypeLabel,
  resolveCatalogRequestType,
  resolveRequestStatus,
} from "@/lib/request-types";
import {
  buildRequestSubmissionPayload,
  mergeSelectedLookupOption,
  resolveLookupOption,
  type BrandOptionRecord,
  type LookupOption,
  type RequestFormValues,
} from "./request-page-client.helpers";

type RequestPageClientProps = {
  initialType: string;
  showIntro?: boolean;
  showHistory?: boolean;
  onSelectTypeStep?: () => void;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  type?: string;
  status?: string;
  completed?: boolean;
  reviewer_comment?: string | null;
};

export function RequestPageClient({
  initialType,
  showIntro = true,
  showHistory = true,
  onSelectTypeStep,
}: RequestPageClientProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const { message } = AntdApp.useApp();
  const messages = getAppMessages(locale).request;
  const [form] = Form.useForm<RequestFormValues>();
  const { submitting, submitError, clearSubmitError, runSubmit } = useEntityFormSubmit(
    messages.submitError,
  );
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [brandOptions, setBrandOptions] = React.useState<LookupOption[]>([]);
  const [brandSearchLoading, setBrandSearchLoading] = React.useState(false);
  const requestType = Form.useWatch("type", form);
  const brandSearchTimerRef = React.useRef<number | null>(null);

  const selectedType = React.useMemo(() => {
    const resolved = resolveCatalogRequestType(initialType);
    return messages.typeOptions.some((option) => option.value === resolved)
      ? resolved
      : "others";
  }, [initialType, messages.typeOptions]);

  const loadRequests = React.useCallback(async () => {
    if (!auth.profile) {
      setRequests([]);
      return;
    }

    setLoadingHistory(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: RequestRecord[] }>(
        "/request/get",
      );
      setRequests(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(messages.historyLoadError);
    } finally {
      setLoadingHistory(false);
    }
  }, [auth.profile, message, messages.historyLoadError]);

  React.useEffect(() => {
    form.setFieldsValue({
      type: selectedType,
      title: "",
      description: "",
      brand: undefined,
    });
  }, [form, selectedType]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadRequests();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadRequests]);

  React.useEffect(() => {
    return () => {
      if (brandSearchTimerRef.current) {
        window.clearTimeout(brandSearchTimerRef.current);
      }
    };
  }, []);

  const runBrandSearch = React.useCallback(
    async (keyword: string) => {
      const trimmed = keyword.trim();

      if (trimmed.length < 3) {
        setBrandOptions((current) =>
          mergeSelectedLookupOption(form.getFieldValue("brand"), current, []),
        );
        setBrandSearchLoading(false);
        return;
      }

      setBrandSearchLoading(true);

      try {
        const response = await fetchBackendWithAuth<{ data?: BrandOptionRecord[] }>(
          "/search/brand",
          {
            method: "POST",
            body: JSON.stringify({
              name: trimmed,
              offset: 0,
              num: 10,
              getTotalCount: false,
            }),
          },
        );

        const nextOptions = (unwrapBackendData(response) ?? [])
          .map(resolveLookupOption)
          .filter((option): option is LookupOption => Boolean(option));

        setBrandOptions((current) =>
          mergeSelectedLookupOption(form.getFieldValue("brand"), current, nextOptions),
        );
      } catch (error) {
        console.error(error);
      } finally {
        setBrandSearchLoading(false);
      }
    },
    [form],
  );

  const scheduleBrandSearch = React.useCallback(
    (keyword: string) => {
      const timer = brandSearchTimerRef.current;
      if (timer) {
        window.clearTimeout(timer);
      }

      brandSearchTimerRef.current = window.setTimeout(() => {
        void runBrandSearch(keyword);
      }, 250);
    },
    [runBrandSearch],
  );

  const onSubmit = React.useCallback(async () => {
    if (!(await isFormFieldsValid(form))) {
      return;
    }

    await runSubmit(async () => {
      const values = form.getFieldsValue(true) as RequestFormValues;
      const payload = buildRequestSubmissionPayload({
        values,
        brandOptions,
        brandLinkedPrefix: messages.brandLinkedPrefix,
      });

      await fetchBackendWithAuth("/request/create", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      message.success(messages.submitSuccess);
      form.setFieldsValue({
        type: values.type,
        title: "",
        description: "",
        brand: undefined,
      });
      setBrandOptions([]);
      void loadRequests();
    });
  }, [
    brandOptions,
    form,
    loadRequests,
    message,
    messages.brandLinkedPrefix,
    messages.submitSuccess,
    runSubmit,
  ]);

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow={messages.eyebrow}
          title={
            <SaveEditorTitleWithType title={messages.title} entityType="request" />
          }
          description={messages.description}
        />
      ) : null}

      <div
        className={
          showHistory
            ? "grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
            : "grid gap-6"
        }
      >
        <SaveEditorSurface>
          {onSelectTypeStep ? (
            <SaveEditorSteps
              currentStep={0}
              entityType="request"
              showPreviewStep={false}
              onSelectTypeStep={onSelectTypeStep}
            />
          ) : null}
          <div className="border-b border-[var(--sm-border-subtle)] pb-4">
            <h2 className="m-0 text-lg font-bold tracking-tight text-[var(--sm-text)] sm:text-xl">
              {messages.newRequest}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {messages.newRequestDescription}
            </p>
          </div>

          {!auth.profile && !auth.loading ? (
            <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-4 text-sm leading-6 text-[var(--sm-text-secondary)] sm:flex-row sm:items-center">
              <span>{messages.signInPrompt}</span>
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--sm-link)] transition hover:bg-[var(--sm-surface-tint)]"
              >
                {messages.openLogin}
              </Link>
            </div>
          ) : null}

          <SaveEditorErrorAlert
            error={submitError}
            onDismiss={clearSubmitError}
            className="mt-5"
          />

          <Form
            form={form}
            layout="vertical"
            className="mt-5 space-y-1"
            disabled={!auth.profile || submitting}
          >
            <Form.Item
              name="type"
              label={messages.typeLabel}
              rules={[{ required: true, message: messages.typeRequired }]}
            >
              <Select
                options={messages.typeOptions.map((option) => ({ ...option }))}
                size="large"
                onChange={(nextType) => {
                  if (nextType !== "family") {
                    form.setFieldValue("brand", undefined);
                    setBrandOptions([]);
                  }
                }}
              />
            </Form.Item>

            {requestType === "family" ? (
              <Form.Item
                name="brand"
                label={messages.brandLabel}
                rules={[{ required: true, message: messages.brandRequired }]}
              >
                <Select
                  allowClear
                  showSearch={{ filterOption: false, onSearch: scheduleBrandSearch }}
                  size="large"
                  options={brandOptions}
                  placeholder={messages.brandPlaceholder}
                  notFoundContent={
                    brandSearchLoading ? messages.searching : messages.typeMoreToSearch
                  }
                  loading={brandSearchLoading}
                />
              </Form.Item>
            ) : null}

            <Form.Item name="title" label={messages.titleLabel}>
              <Input size="large" placeholder={messages.titlePlaceholder} />
            </Form.Item>

            <Form.Item
              name="description"
              label={messages.descriptionLabel}
              rules={[{ required: true, message: messages.descriptionRequired }]}
              className="!mb-0"
            >
              <Input.TextArea
                rows={8}
                placeholder={messages.descriptionPlaceholder}
              />
            </Form.Item>

            <div className="flex justify-end border-t border-[var(--sm-border-subtle)] pt-5">
              <Button
                type="primary"
                size="large"
                loading={submitting}
                onClick={() => void onSubmit()}
                disabled={!auth.profile}
              >
                {messages.submit}
              </Button>
            </div>
          </Form>
        </SaveEditorSurface>

        {showHistory ? (
          <SaveEditorSurface>
            <div className="border-b border-[var(--sm-border-subtle)] pb-4">
              <h2 className="m-0 text-lg font-bold tracking-tight text-[var(--sm-text)] sm:text-xl">
                {messages.recentRequests}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
                {messages.recentRequestsDescription}
              </p>
            </div>

            <Table<RequestRecord>
              className="mt-5"
              rowKey="pkey"
              loading={loadingHistory}
              dataSource={requests}
              pagination={false}
              locale={{
                emptyText: (
                  <AppEmpty
                    description={
                      auth.profile
                        ? messages.emptySignedIn
                        : messages.emptySignedOut
                    }
                  />
                ),
              }}
              columns={[
                {
                  title: messages.columns.type,
                  dataIndex: "type",
                  key: "type",
                  render: (value: string | undefined) => (
                    <span className="inline-flex rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {getRequestTypeLabel(value, messages.typeLabels, messages.unknown)}
                    </span>
                  ),
                },
                {
                  title: messages.columns.status,
                  dataIndex: "completed",
                  key: "completed",
                  render: (_value: boolean | undefined, record: RequestRecord) => {
                    const status = resolveRequestStatus(record);
                    const label =
                      status === "denied"
                        ? messages.denied
                        : record.status?.trim().toLowerCase() === "accepted"
                          ? messages.accepted
                          : status === "accepted"
                            ? messages.completed
                            : messages.inReview;
                    const colorClass =
                      status === "denied"
                        ? "bg-[var(--sm-surface-subtle)] text-red-600 dark:text-red-400"
                        : status === "accepted"
                          ? "bg-[var(--sm-surface-tint)] text-[var(--sm-accent-emerald)]"
                          : "bg-[var(--sm-surface-subtle)] text-[var(--sm-accent-amber)]";

                    return (
                      <span
                        className={[
                          "inline-flex rounded-[var(--sm-radius-pill)] px-2.5 py-0.5 text-xs font-bold",
                          colorClass,
                        ].join(" ")}
                      >
                        {label}
                      </span>
                    );
                  },
                },
                {
                  title: messages.columns.description,
                  dataIndex: "description",
                  key: "description",
                  render: (value: string | undefined) => (
                    <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-[var(--sm-text-secondary)]">
                      {value ?? messages.noDescription}
                    </p>
                  ),
                },
                {
                  title: messages.columns.reviewer,
                  dataIndex: "reviewer_comment",
                  key: "reviewer_comment",
                  render: (value: string | null | undefined) => (
                    <span className="text-sm text-[var(--sm-text-muted)]">
                      {value && value.trim() ? value : messages.noReviewerComment}
                    </span>
                  ),
                },
              ]}
            />
          </SaveEditorSurface>
        ) : null}
      </div>
    </section>
  );
}
