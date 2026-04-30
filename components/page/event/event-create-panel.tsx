"use client";

import Link from "next/link";
import { Button, Form, Input, Select, Switch, message } from "antd";
import React from "react";

import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { useAuth } from "@/components/providers/auth-provider";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";

const eventTypeOptions = [
  { label: "Sale", value: "sale" },
  { label: "Launch", value: "launch" },
  { label: "Holiday", value: "holiday" },
  { label: "Promotion", value: "promotion" },
  { label: "Other", value: "other" },
];

type EventCreateValues = {
  name: string;
  description: string;
  event_type: string;
  start_time: string;
  end_time: string;
  allday: boolean;
  ignore_timezone: boolean;
  tz: string;
};

type EventCreatePanelProps = {
  embedded?: boolean;
};

export function EventCreatePanel({ embedded = false }: EventCreatePanelProps) {
  const auth = useAuth();
  const [form] = Form.useForm<EventCreateValues>();
  const [submitting, setSubmitting] = React.useState(false);
  const descriptionPreview = Form.useWatch("description", form);

  React.useEffect(() => {
    form.setFieldsValue({
      event_type: "sale",
      allday: true,
      ignore_timezone: false,
      tz: "America/Los_Angeles",
    });
  }, [form]);

  const onSubmit = React.useCallback(async () => {
    const values = await form.validateFields();
    setSubmitting(true);

    try {
      await fetchBackendWithAuth("/event", {
        method: "POST",
        body: JSON.stringify(values),
      });
      message.success("Event shared for review.");
      form.resetFields();
    } catch (error) {
      console.error(error);
      message.error("We couldn't share that event.");
    } finally {
      setSubmitting(false);
    }
  }, [form]);

  return (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Share Event</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            {embedded
              ? "Share a dated event that can be linked from news posts and listings."
              : "The old event-create flow is back on this route. New events are sent to the existing moderation pipeline."}
          </p>
        </div>
        {!auth.profile && !auth.loading ? (
          <Link href="/login" className="text-sm font-medium text-[#007c83] underline">
            Sign in
          </Link>
        ) : null}
      </div>

      <Form
        form={form}
        layout="vertical"
        disabled={!auth.profile}
        className="mt-6 grid gap-4 md:grid-cols-2"
      >
        <Form.Item
          name="name"
          label="Event name"
          className="md:col-span-2"
          rules={[{ required: true, message: "Event name is required." }]}
        >
          <Input size="large" />
        </Form.Item>

        <Form.Item name="event_type" label="Event type">
          <Select size="large" options={eventTypeOptions} />
        </Form.Item>

        <Form.Item name="tz" label="Timezone">
          <Input size="large" />
        </Form.Item>

        <Form.Item
          name="start_time"
          label="Start"
          rules={[{ required: true, message: "Start time is required." }]}
        >
          <Input size="large" type="datetime-local" />
        </Form.Item>

        <Form.Item
          name="end_time"
          label="End"
          rules={[{ required: true, message: "End time is required." }]}
        >
          <Input size="large" type="datetime-local" />
        </Form.Item>

        <Form.Item
          name="description"
          label="Description"
          className="md:col-span-2"
          rules={[{ required: true, message: "Description is required." }]}
        >
          <Input.TextArea
            rows={6}
            placeholder="Write the event details in Markdown."
          />
        </Form.Item>

        {descriptionPreview?.trim() ? (
          <div className="md:col-span-2 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-5">
            <MarkdownContent content={descriptionPreview} />
          </div>
        ) : null}

        <Form.Item name="allday" label="All day" valuePropName="checked">
          <Switch />
        </Form.Item>

        <Form.Item
          name="ignore_timezone"
          label="Ignore timezone"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      </Form>

      <Button
        className="mt-2"
        type="primary"
        size="large"
        disabled={!auth.profile}
        loading={submitting}
        onClick={() => void onSubmit()}
      >
        Share Event
      </Button>
    </div>
  );
}
