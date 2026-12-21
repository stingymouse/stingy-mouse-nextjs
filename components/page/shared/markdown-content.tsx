"use client";

import React from "react";
import { Form } from "antd";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

type MarkdownContentProps = {
  content: string;
  className?: string;
};

type MarkdownEditorPreviewProps = {
  editor: React.ReactNode;
  preview: string | null | undefined;
  previewLabel?: string | null;
  className?: string;
  previewClassName?: string;
};

function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href);
}

export function MarkdownContent({
  content,
  className,
}: MarkdownContentProps) {
  return (
    <div
      data-component="MarkdownContent"
      className={cn(
        "break-words",
        "[&_a]:font-medium [&_a]:text-[var(--sm-link)] [&_a]:underline [&_a]:decoration-[var(--sm-brand-450)]/65 [&_a]:underline-offset-[3px]",
        "[&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--sm-border-strong)] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-[var(--sm-text-muted)]",
        "[&_code]:rounded-[var(--sm-radius-sm)] [&_code]:bg-[var(--sm-surface-tint)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.95em] [&_code]:text-[var(--sm-text)]",
        "[&_h1]:mt-5 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:leading-tight [&_h1]:text-[var(--sm-text)]",
        "[&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:leading-tight [&_h2]:text-[var(--sm-text)]",
        "[&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:leading-snug [&_h3]:text-[var(--sm-text)]",
        "[&_hr]:my-4 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-[var(--sm-border)]",
        "[&_li>p]:my-0",
        "[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5",
        "[&_p]:my-0 [&_p]:leading-7",
        "[&_p+p]:mt-3",
        "[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:border [&_pre]:border-[var(--sm-border)] [&_pre]:bg-[var(--sm-surface-subtle)] [&_pre]:p-3",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_strong]:font-semibold [&_strong]:text-[var(--sm-text)]",
        "[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse",
        "[&_tbody_td]:border [&_tbody_td]:border-[var(--sm-border)] [&_tbody_td]:px-3 [&_tbody_td]:py-2",
        "[&_thead_th]:border [&_thead_th]:border-[var(--sm-border)] [&_thead_th]:bg-[var(--sm-surface-subtle)] [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left",
        "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, ...props }) => (
            <a
              {...props}
              href={href}
              target={href && isExternalHref(href) ? "_blank" : undefined}
              rel={href && isExternalHref(href) ? "noreferrer noopener" : undefined}
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function MarkdownEditorPreview({
  editor,
  preview,
  previewLabel = "Preview",
  className,
  previewClassName,
}: MarkdownEditorPreviewProps) {
  const hasPreview = Boolean(preview?.trim());

  return (
    <div
      className={cn(
        "grid gap-4 transition-[grid-template-columns] duration-300 ease-out",
        hasPreview
          ? "grid-cols-1 lg:[grid-template-columns:minmax(0,1fr)_minmax(0,1fr)] lg:items-start"
          : "grid-cols-1 lg:[grid-template-columns:minmax(0,1fr)]",
        className,
      )}
    >
      {editor}
      {hasPreview ? (
        previewLabel ? (
          <Form.Item
            label={previewLabel}
            className="mb-0 animate-in fade-in-0 slide-in-from-right-2 duration-300"
          >
            <div
              className={cn(
                "rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4",
                previewClassName,
              )}
            >
              <MarkdownContent content={preview ?? ""} />
            </div>
          </Form.Item>
        ) : (
          <div
            className={cn(
              "animate-in fade-in-0 slide-in-from-right-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 duration-300",
              previewClassName,
            )}
          >
            <MarkdownContent content={preview ?? ""} />
          </div>
        )
      ) : null}
    </div>
  );
}
