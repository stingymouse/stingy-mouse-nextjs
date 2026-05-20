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
    const merged = normalizeUploadFiles(
      [...fileList, nextFile],
      maxCount,
    );

    onChange(merged);
    setExternalUrl("");
  }, [externalUrl, fileList, invalidUrlMessage, maxCount, message, onChange]);

  return (
    <div
      className={joinClasses(
        "rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5",
        className,
      )}
    >
      <p className="mb-4 text-sm font-medium text-slate-900">{label}</p>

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
              <div className="flex h-full min-h-[6.5rem] flex-col items-center justify-center px-3 text-center text-sm text-slate-600">
                <PlusOutlined className="block text-lg" />
                <span className="mt-2 leading-5">{uploadButtonLabel}</span>
              </div>
            )}
          </Upload>
        </div>

        <div className="space-y-3">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-900">{externalUrlLabel}</p>
            <div className="flex flex-wrap gap-2">
              <Input
                size="large"
                value={externalUrl}
                disabled={disabled}
                placeholder={externalUrlPlaceholder}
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
          </div>
          <p className="text-sm leading-6 text-slate-500">{externalUrlHint}</p>
        </div>
      </div>

      {hint ? <p className="mt-3 text-sm leading-6 text-slate-500">{hint}</p> : null}
    </div>
  );
}
