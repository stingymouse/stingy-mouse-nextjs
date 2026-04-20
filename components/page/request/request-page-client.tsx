"use client";

import Link from "next/link";
import { Button, Form, Input, Select, Table, message } from "antd";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

type RequestPageClientProps = {
  initialType: string;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  type?: string;
  completed?: boolean;
  reviewer_comment?: string | null;
};

const requestTypeOptions = [
  { value: "site", label: "Add a Site / Store" },
  { value: "brand", label: "Add a Brand" },
  { value: "family", label: "Add an Item Family" },
  { value: "others", label: "Others" },
];

export function RequestPageClient({ initialType }: RequestPageClientProps) {
  const auth = useAuth();
  const [form] = Form.useForm<{ type: string; description: string }>();
  const [submitting, setSubmitting] = React.useState(false);
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);

  const selectedType = React.useMemo(() => {
    return requestTypeOptions.some((option) => option.value === initialType)
      ? initialType
      : "brand";
  }, [initialType]);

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
      message.error("We couldn't load your prior requests.");
    } finally {
      setLoadingHistory(false);
    }
  }, [auth.profile]);

  React.useEffect(() => {
    form.setFieldsValue({
      type: selectedType,
      description: "",
    });
  }, [form, selectedType]);

  React.useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const onSubmit = React.useCallback(async () => {
    const values = await form.validateFields();
    setSubmitting(true);

    try {
      await fetchBackendWithAuth("/request/create", {
        method: "POST",
        body: JSON.stringify(values),
      });

      message.success("Request submitted. We will review it shortly.");
      form.setFieldValue("description", "");
      void loadRequests();
    } catch (error) {
      console.error(error);
      message.error("We couldn't submit that request.");
    } finally {
      setSubmitting(false);
    }
  }, [form, loadRequests]);

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Request"
        title="Request a new site, brand, or item family"
        description="This route now restores the legacy StingyMouse request flow. Signed-in users can submit catalog gaps or other feedback directly to the existing backend."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">New Request</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Tell us what is missing and include any links, names, or context that
            would help moderation review it quickly.
          </p>

          {!auth.profile && !auth.loading ? (
            <div className="mt-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
              Sign in to submit a request.
              {" "}
              <Link href="/login" className="font-medium text-[#007c83] underline">
                Open login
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
              label="Type of request"
              rules={[{ required: true, message: "Choose a request type." }]}
            >
              <Select
                options={requestTypeOptions}
                size="large"
              />
            </Form.Item>

            <Form.Item
              name="description"
              label="Description"
              rules={[{ required: true, message: "Add some request details." }]}
            >
              <Input.TextArea
                rows={10}
                placeholder="Include names, URLs, screenshots, or any details that would help review the request."
              />
            </Form.Item>

            <Button
              type="primary"
              size="large"
              loading={submitting}
              onClick={() => void onSubmit()}
              disabled={!auth.profile}
            >
              Submit Request
            </Button>
          </Form>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Your Recent Requests</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            This mirrors the old personal request history, including completion
            state and reviewer feedback.
          </p>

          <Table<RequestRecord>
            className="mt-6"
            rowKey="pkey"
            loading={loadingHistory}
            dataSource={requests}
            pagination={false}
            locale={{
              emptyText: auth.profile
                ? "No requests have been submitted yet."
                : "Sign in to view your request history.",
            }}
            columns={[
              {
                title: "Type",
                dataIndex: "type",
                key: "type",
                render: (value: string | undefined) => value ?? "Unknown",
              },
              {
                title: "Status",
                dataIndex: "completed",
                key: "completed",
                render: (value: boolean | undefined) =>
                  value ? "Completed" : "In review",
              },
              {
                title: "Description",
                dataIndex: "description",
                key: "description",
                render: (value: string | undefined) => (
                  <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-slate-600">
                    {value ?? "No description provided."}
                  </p>
                ),
              },
              {
                title: "Reviewer",
                dataIndex: "reviewer_comment",
                key: "reviewer_comment",
                render: (value: string | null | undefined) => (
                  <span className="text-sm text-slate-600">
                    {value && value.trim() ? value : "No reviewer comment yet."}
                  </span>
                ),
              },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
