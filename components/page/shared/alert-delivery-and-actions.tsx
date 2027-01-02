"use client";

import { InfoCircleOutlined } from "@ant-design/icons";
import { Button, Form, Radio } from "antd";
import Link from "next/link";
import React from "react";

type AlertDeliveryMessages = {
  deliverFrequency: string;
  frequencyNow: string;
  frequencyDay: string;
  frequencyWeek: string;
  notificationMethod: string;
  email: string;
  text?: string;
  textUnavailable?: string;
  save: string;
  cancel: string;
};

type GlobalOutAppNoticeMessages = {
  globalOutAppNoticePrefix: string;
  globalOutAppNoticeLink: string;
  globalOutAppNoticeSuffix: string;
};

export function AlertDeliveryFields({
  notificationEnabled,
  profileEmail,
  messages,
  showTextOption = false,
}: {
  notificationEnabled: boolean;
  profileEmail: string | null;
  messages: AlertDeliveryMessages;
  showTextOption?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-3.5 @[28rem]:grid-cols-2">
      <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
        <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {messages.deliverFrequency}
        </h4>
        <Form.Item name="frequency" className="!mb-0">
          <Radio.Group disabled={!notificationEnabled} className="grid gap-2">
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
          <Radio.Group disabled={!notificationEnabled} className="grid gap-2">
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
            {showTextOption && messages.text ? (
              <Radio value="text" disabled className="!items-start">
                <span className="wrap-anywhere">
                  {messages.text}
                  {messages.textUnavailable ? (
                    <span className="block text-xs text-[var(--sm-text-muted)]">
                      {messages.textUnavailable}
                    </span>
                  ) : null}
                </span>
              </Radio>
            ) : null}
          </Radio.Group>
        </Form.Item>
      </div>
    </div>
  );
}

export function AlertFooterActions({
  notice,
  dirty,
  saving,
  saveLabel,
  cancelLabel,
  disableCancelWhileSaving = false,
  onSave,
  onCancel,
}: {
  notice: GlobalOutAppNoticeMessages;
  dirty: boolean;
  saving: boolean;
  saveLabel: string;
  cancelLabel: string;
  disableCancelWhileSaving?: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <>
      <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-[var(--sm-text-muted)]">
        <InfoCircleOutlined
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-[var(--sm-text-muted)]"
        />
        <span>
          {notice.globalOutAppNoticePrefix}
          <Link
            href="/notifications?highlight=out-app"
            className="font-semibold text-[var(--sm-link)] hover:underline"
          >
            {notice.globalOutAppNoticeLink}
          </Link>
          {notice.globalOutAppNoticeSuffix}
        </span>
      </p>

      {dirty ? (
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button
            type="primary"
            loading={saving}
            onClick={onSave}
            className="!rounded-[var(--sm-radius-md)] !px-5 !font-semibold !shadow-none"
          >
            {saveLabel}
          </Button>
          <Button
            onClick={onCancel}
            disabled={disableCancelWhileSaving ? saving : undefined}
            className="!rounded-[var(--sm-radius-md)] !border-[var(--sm-border)] !bg-[var(--sm-surface)] !px-5 !font-semibold !text-[var(--sm-text)]"
          >
            {cancelLabel}
          </Button>
        </div>
      ) : null}
    </>
  );
}
