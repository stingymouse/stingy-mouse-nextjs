"use client";

import { PlusOutlined } from "@ant-design/icons";
import { App as AntdApp, Button, Input, Upload, type UploadFile } from "antd";
import React from "react";

import {
  isHttpUrl,
  normalizeUploadFiles,
  toExternalUrlUploadFile,
} from "@/lib/entity-image-files";

type EntityImageAssociationFieldProps = {
  label: string;
  hint?: string;
  fileList: UploadFile[];
  onChange: (files: UploadFile[]) => void;
  uploadButtonLabel?: string;
  externalUrlLabel?: string;
  externalUrlPlaceholder?: string;
  externalUrlButtonLabel?: string;
  externalUrlHint?: string;
  invalidUrlMessage?: string;
  uploadTypeError?: string;
  uploadSizeError?: string;
  multiple?: boolean;
  maxCount?: number;
  disabled?: boolean;
  className?: string;
};

function joinClasses(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function EntityImageAssociationField({
  label,
  hint,
  fileList,
  onChange,
  uploadButtonLabel = "Upload image",
  externalUrlLabel = "External image URL",
  externalUrlPlaceholder = "https://cdn.example.com/image.png",
  externalUrlButtonLabel = "Add URL",
  externalUrlHint = "Paste a direct http or https image URL.",
  invalidUrlMessage = "Enter a valid image URL.",
  uploadTypeError = "Only image files are allowed.",
  uploadSizeError = "Images must be 5MB or smaller.",
  multiple = true,
  maxCount,
  disabled = false,
  className,
}: EntityImageAssociationFieldProps) {
  const { message } = AntdApp.useApp();
  const [externalUrl, setExternalUrl] = React.useState("");

  const handleAddExternalUrl = React.useCallback(() => {
    const nextUrl = externalUrl.trim();

    if (!nextUrl) {
      return;
    }

    if (!isHttpUrl(nextUrl)) {
      message.error(invalidUrlMessage);
      return;
    }

    const nextFile = toExternalUrlUploadFile(nextUrl);
    const merged = normalizeUploadFiles([...fileList, nextFile], maxCount);

    onChange(merged);
    setExternalUrl("");
  }, [externalUrl, fileList, invalidUrlMessage, maxCount, message, onChange]);

  const countLabel =
    typeof maxCount === "number"
      ? `${fileList.length} / ${maxCount}`
      : fileList.length > 0
        ? `${fileList.length} attached`
        : null;

  return (
    <div
      className={joinClasses(
        "rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface)] p-4 sm:p-5",
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm font-semibold text-[var(--sm-text)]">{label}</p>
        {countLabel ? (
          <span className="sm-numeral rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sm-text-muted)]">
            {countLabel}
          </span>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Upload
            accept="image/*"
            multiple={multiple}
            maxCount={maxCount}
            listType="picture-card"
            disabled={disabled}
            fileList={fileList}
            beforeUpload={(file) => {
              const fileType = file.type || "";

              if (!fileType.startsWith("image/")) {
                message.error(uploadTypeError);
                return Upload.LIST_IGNORE;
              }

              if (file.size / 1024 / 1024 > 5) {
                message.error(uploadSizeError);
                return Upload.LIST_IGNORE;
              }

              return false;
            }}
            onChange={({ fileList: nextFileList }) => {
              onChange(normalizeUploadFiles(nextFileList, maxCount));
            }}
            onRemove={(file) => {
              onChange(fileList.filter((entry) => entry.uid !== file.uid));
            }}
          >
            {typeof maxCount === "number" && fileList.length >= maxCount ? null : (
              <div className="flex h-full min-h-[6.5rem] flex-col items-center justify-center px-3 text-center text-xs font-medium text-[var(--sm-text-secondary)]">
                <PlusOutlined className="block text-base text-[var(--sm-link)]" />
                <span className="mt-2 leading-5">{uploadButtonLabel}</span>
              </div>
            )}
          </Upload>
        </div>

        <div className="space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4">
          <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {externalUrlLabel}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              size="large"
              value={externalUrl}
              disabled={disabled}
              placeholder={externalUrlPlaceholder}
              aria-label={externalUrlPlaceholder}
              className="flex-1"
              onChange={(event) => setExternalUrl(event.target.value)}
              onPressEnter={(event) => {
                event.preventDefault();
                handleAddExternalUrl();
              }}
            />
            <Button
              size="large"
              disabled={disabled}
              onClick={handleAddExternalUrl}
            >
              {externalUrlButtonLabel}
            </Button>
          </div>
          <p className="m-0 text-xs leading-5 text-[var(--sm-text-muted)]">
            {externalUrlHint}
          </p>
        </div>
      </div>

      {hint ? (
        <p className="mt-3.5 text-xs leading-5 text-[var(--sm-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
