"use client";

import React from "react";
import { Alert, App as AntdApp, Input, Modal, Select } from "antd";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import {
  resolveCatalogRequestType,
  type CatalogRequestType,
} from "@/lib/request-types";
import { buildCurrentPageLink } from "./request-page-client.helpers";

export type CatalogRequestModalProps = {
  open: boolean;
  onClose: () => void;
  initialType: CatalogRequestType;
  mode?: "add" | "change";
  targetName?: string | null;
  targetContext?: string | null;
  entityId?: string | null;
  onSubmitted?: () => void;
};

type CatalogRequestDialogProps = Omit<CatalogRequestModalProps, "open">;

function CatalogRequestDialog({
  onClose,
  initialType,
  mode = "add",
  targetName,
  targetContext,
  entityId,
  onSubmitted,
}: CatalogRequestDialogProps) {
  const locale = useLocaleOrDefault();
  const messages = getAppMessages(locale).request;
  const { message } = AntdApp.useApp();

  const normalizedType = resolveCatalogRequestType(initialType);
  const typeLabel = messages.typeLabels[normalizedType] ?? normalizedType;
  const defaultTitle =
    mode === "change" && targetName
      ? formatMessage(messages.modalTitleChange, { target: targetName })
      : formatMessage(messages.modalTitleAdd, { type: typeLabel });

  const [requestType, setRequestType] =
    React.useState<CatalogRequestType>(normalizedType);
  const [title, setTitle] = React.useState(defaultTitle);
  const [description, setDescription] = React.useState("");
  const [validationError, setValidationError] = React.useState<string | null>(
    null,
  );
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async () => {
    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setValidationError(messages.descriptionRequired);
      return;
    }

    setValidationError(null);
    setSubmitting(true);
    try {
      const descriptionLines: string[] = [];
      if (targetContext?.trim()) {
        descriptionLines.push(
          `${messages.targetContextPrefix}${targetContext.trim()}`,
        );
      } else if (targetName?.trim()) {
        descriptionLines.push(
          `${messages.targetContextPrefix}${targetName.trim()}`,
        );
      }
      if (typeof window !== "undefined") {
        descriptionLines.push(
          `Page: ${buildCurrentPageLink(targetName?.trim() || typeLabel)}`,
        );
      }
      if (descriptionLines.length > 0) {
        descriptionLines.push("");
      }
      descriptionLines.push(trimmedDescription);

      await fetchBackendWithAuth("/request/create", {
        method: "POST",
        body: JSON.stringify({
          ...(entityId ? { entity_id: entityId } : {}),
          type: requestType,
          title: title.trim() || defaultTitle,
          description: descriptionLines.join("\n"),
        }),
      });

      message.success(messages.submitSuccess);
      onSubmitted?.();
      onClose();
    } catch (error) {
      console.error(error);
      message.error(messages.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      title={defaultTitle}
      okText={messages.submit}
      confirmLoading={submitting}
      onOk={() => void handleSubmit()}
      onCancel={onClose}
      destroyOnHidden
    >
      <p className="mb-4 text-sm leading-6 text-[var(--sm-text-secondary)]">
        {messages.modalHint}
      </p>
      <div className="space-y-4">
        <div>
          <label
            htmlFor="catalog-request-type"
            className="mb-1.5 block text-sm font-medium text-[var(--sm-text)]"
          >
            {messages.typeLabel}
          </label>
          <Select
            id="catalog-request-type"
            className="w-full"
            value={requestType}
            onChange={(nextValue) =>
              setRequestType(resolveCatalogRequestType(nextValue))
            }
            options={messages.typeOptions.map((option) => ({ ...option }))}
            aria-label={messages.typeLabel}
          />
        </div>

        <div>
          <label
            htmlFor="catalog-request-title"
            className="mb-1.5 block text-sm font-medium text-[var(--sm-text)]"
          >
            {messages.titleLabel}
          </label>
          <Input
            id="catalog-request-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={messages.titlePlaceholder}
          />
        </div>

        <div>
          <label
            htmlFor="catalog-request-description"
            className="mb-1.5 block text-sm font-medium text-[var(--sm-text)]"
          >
            {messages.descriptionLabel}
          </label>
          <Input.TextArea
            id="catalog-request-description"
            rows={6}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              if (validationError) {
                setValidationError(null);
              }
            }}
            placeholder={messages.descriptionPlaceholder}
          />
        </div>

        {validationError ? (
          <Alert type="error" title={validationError} showIcon />
        ) : null}
      </div>
    </Modal>
  );
}

export function CatalogRequestModal({
  open,
  ...props
}: CatalogRequestModalProps) {
  if (!open) {
    return null;
  }

  const dialogKey = `${props.initialType}:${props.mode ?? "add"}:${props.targetName ?? ""}:${props.entityId ?? ""}`;
  return <CatalogRequestDialog key={dialogKey} {...props} />;
}
