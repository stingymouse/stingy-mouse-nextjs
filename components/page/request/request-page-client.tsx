"use client";

import Link from "next/link";
import { App as AntdApp, Button, Form, Input, Select, Table } from "antd";
import React from "react";

import { MarkdownEditorPreview } from "@/components/page/shared/markdown-content";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

type RequestPageClientProps = {
  initialType: string;
  showIntro?: boolean;
  showHistory?: boolean;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  type?: string;
  completed?: boolean;
  reviewer_comment?: string | null;
};

type RequestFormValues = {
  type: string;
  description: string;
  brand?: string;
};

type BrandOptionRecord = Record<string, unknown>;

type LookupOption = {
  value: string;
  label: string;
};

function resolveLookupOption(record: BrandOptionRecord): LookupOption | null {
  const value = typeof record.pkey === "string" && record.pkey.trim() ? record.pkey.trim() : null;
  if (!value) {
    return null;
  }

  const label =
    (typeof record.name === "string" && record.name.trim() ? record.name.trim() : null) ??
    value;

  return { value, label };
}

function mergeSelectedLookupOption(
  selectedValue: string | undefined,
  current: LookupOption[],
  incoming: LookupOption[],
) {
  if (!selectedValue) {
    return incoming;
  }

  const selectedOption =
    incoming.find((option) => option.value === selectedValue) ??
    current.find((option) => option.value === selectedValue);

  return selectedOption
    ? [selectedOption, ...incoming.filter((option) => option.value !== selectedOption.value)]
    : incoming;
}

function buildCurrentPageLink(label: string) {
  if (typeof window === "undefined") {
    return label;
  }

  return `[${label}](${window.location.href})`;
}

export function RequestPageClient({
  initialType,
  showIntro = true,
  showHistory = true,
}: RequestPageClientProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const { message } = AntdApp.useApp();
  const messages = getAppMessages(locale).request;
  const [form] = Form.useForm<RequestFormValues>();
  const [submitting, setSubmitting] = React.useState(false);
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [brandOptions, setBrandOptions] = React.useState<LookupOption[]>([]);
  const [brandSearchLoading, setBrandSearchLoading] = React.useState(false);
  const requestType = Form.useWatch("type", form);
  const descriptionPreview = Form.useWatch("description", form);
  const brandSearchTimerRef = React.useRef<number | null>(null);

  const selectedType = React.useMemo(() => {
    return messages.typeOptions.some((option) => option.value === initialType)
      ? initialType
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
    const timer = brandSearchTimerRef.current;

    return () => {
      if (timer) {
        window.clearTimeout(timer);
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
    const values = await form.validateFields();
    setSubmitting(true);

    try {
      const selectedBrand =
        values.brand
          ? brandOptions.find((option) => option.value === values.brand) ?? null
          : null;
      const description =
        values.type === "family" && selectedBrand
          ? [
              `${messages.brandLinkedPrefix}${selectedBrand.label} (${selectedBrand.value})`,
              `Page: ${buildCurrentPageLink(selectedBrand.label)}`,
              "",
              values.description,
            ].join("\n")
          : [
              `Page: ${buildCurrentPageLink("Request page")}`,
              "",
              values.description,
            ].join("\n");

      await fetchBackendWithAuth("/request/create", {
        method: "POST",
        body: JSON.stringify({
          type: values.type,
          title:
            values.type === "family" && selectedBrand
              ? `Request to change: ${selectedBrand.label}`
              : `Request: ${values.type}`,
          description,
        }),
      });

      message.success(messages.submitSuccess);
      form.setFieldsValue({
        type: values.type,
        description: "",
        brand: undefined,
      });
      setBrandOptions([]);
      void loadRequests();
    } catch (error) {
      console.error(error);
      message.error(messages.submitError);
    } finally {
      setSubmitting(false);
    }
  }, [
    brandOptions,
    form,
    loadRequests,
    message,
    messages.brandLinkedPrefix,
    messages.submitError,
    messages.submitSuccess,
  ]);

  return (
    <section className="space-y-8">
      {showIntro ? (
        <PageIntro
          eyebrow={messages.eyebrow}
          title={messages.title}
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
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">{messages.newRequest}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            {messages.newRequestDescription}
          </p>

          {!auth.profile && !auth.loading ? (
            <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
              {messages.signInPrompt}
              {" "}
              <Link href="/login" className="font-medium text-[#007c83] underline">
                {messages.openLogin}
              </Link>
            </div>
          ) : null}

          <Form
            form={form}
            layout="vertical"
            className="mt-6"
            disabled={!auth.profile}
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
                  showSearch
                  filterOption={false}
                  size="large"
                  options={brandOptions}
                  placeholder={messages.brandPlaceholder}
                  notFoundContent={
                    brandSearchLoading ? messages.searching : messages.typeMoreToSearch
                  }
                  onSearch={scheduleBrandSearch}
                  loading={brandSearchLoading}
                />
              </Form.Item>
            ) : null}

            <MarkdownEditorPreview
              preview={descriptionPreview}
              editor={(
                <Form.Item
                  name="description"
                  label={messages.descriptionLabel}
                  rules={[{ required: true, message: messages.descriptionRequired }]}
                  className="mb-0"
                >
                  <Input.TextArea
                    rows={10}
                    placeholder={messages.descriptionPlaceholder}
                  />
                </Form.Item>
              )}
            />

            <Button
              type="primary"
              size="large"
              loading={submitting}
              onClick={() => void onSubmit()}
              disabled={!auth.profile}
            >
              {messages.submit}
            </Button>
          </Form>
        </div>

        {showHistory ? (
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h2 className="text-xl font-semibold text-slate-900">{messages.recentRequests}</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              {messages.recentRequestsDescription}
            </p>

            <Table<RequestRecord>
              className="mt-6"
              rowKey="pkey"
              loading={loadingHistory}
              dataSource={requests}
              pagination={false}
              locale={{
                emptyText: auth.profile
                  ? messages.emptySignedIn
                  : messages.emptySignedOut,
              }}
              columns={[
                {
                  title: messages.columns.type,
                  dataIndex: "type",
                  key: "type",
                  render: (value: string | undefined) => value ?? messages.unknown,
                },
                {
                  title: messages.columns.status,
                  dataIndex: "completed",
                  key: "completed",
                  render: (value: boolean | undefined) =>
                    value ? messages.completed : messages.inReview,
                },
                {
                  title: messages.columns.description,
                  dataIndex: "description",
                  key: "description",
                  render: (value: string | undefined) => (
                    <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-slate-600">
                      {value ?? messages.noDescription}
                    </p>
                  ),
                },
                {
                  title: messages.columns.reviewer,
                  dataIndex: "reviewer_comment",
                  key: "reviewer_comment",
                  render: (value: string | null | undefined) => (
                    <span className="text-sm text-slate-600">
                      {value && value.trim() ? value : messages.noReviewerComment}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
