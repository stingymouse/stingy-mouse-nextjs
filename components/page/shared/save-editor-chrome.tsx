"use client";

import Link from "next/link";
import { Button, Steps } from "antd";
import type { ReactNode } from "react";

type SaveEditorSurfaceProps = {
  children: ReactNode;
  className?: string;
};

type SaveEditorNoticesProps = {
  showSignInNotice: boolean;
  signInPrompt: string;
  showRequestNotice: boolean;
  requestPrompt: string;
};

type SaveEditorStepsProps = {
  currentStep: number;
  detailsLabel?: string;
  previewLabel?: string;
  doneLabel?: string;
  className?: string;
};

type SaveEditorSectionProps = {
  step?: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  gridClassName?: string;
};

type SaveEditorErrorAlertProps = {
  error: string | null;
  onDismiss?: () => void;
  className?: string;
};

type SaveEditorPreviewBannerProps = {
  title?: string;
  description?: string;
};

type SaveEditorActionsRowProps = {
  footerAction?: ReactNode;
  previousLabel?: string;
  nextLabel?: string;
  submitLabel?: string;
  showPrevious?: boolean;
  showNext?: boolean;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
  submitDisabled?: boolean;
  submitLoading?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  onSubmit?: () => void;
};

export function SaveEditorSurface({
  children,
  className = "",
}: SaveEditorSurfaceProps) {
  return (
    <div
      className={[
        "sm-card p-5 sm:p-7",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

export function SaveEditorNotices({
  showSignInNotice,
  signInPrompt,
  showRequestNotice,
  requestPrompt,
}: SaveEditorNoticesProps) {
  return (
    <>
      {showSignInNotice ? (
        <div
          role="status"
          className="mb-6 flex flex-col items-start justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-4 text-sm leading-6 text-[var(--sm-text-secondary)] sm:flex-row sm:items-center"
        >
          <span>{signInPrompt}</span>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--sm-link)] transition hover:bg-[var(--sm-surface-tint)]"
          >
            Open login
          </Link>
        </div>
      ) : null}

      {showRequestNotice ? (
        <div
          role="status"
          className="mb-6 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]/60 px-5 py-3.5 text-sm leading-6 text-[var(--sm-text-secondary)]"
        >
          <span className="mr-2 inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border)]">
            Review Queue
          </span>
          {requestPrompt}
        </div>
      ) : null}
    </>
  );
}

export function SaveEditorSteps({
  currentStep,
  detailsLabel = "Details",
  previewLabel = "Preview",
  doneLabel = "Done",
  className = "mb-6",
}: SaveEditorStepsProps) {
  return (
    <div
      className={[
        "rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3.5 sm:px-6",
        className,
      ].join(" ")}
    >
      <Steps
        current={currentStep}
        size="small"
        items={[
          { title: detailsLabel },
          { title: previewLabel },
          { title: doneLabel },
        ]}
      />
    </div>
  );
}

export function SaveEditorSection({
  step,
  title,
  description,
  children,
  className = "",
  gridClassName = "grid gap-4 md:grid-cols-2",
}: SaveEditorSectionProps) {
  return (
    <div
      className={[
        "md:col-span-2 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/55 p-4 sm:p-5",
        className,
      ].join(" ")}
    >
      <div className="mb-4 border-b border-[var(--sm-border-subtle)] pb-3">
        <div className="flex items-center gap-2.5">
          {step ? (
            <span className="sm-numeral inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 text-[11px] font-bold text-[var(--sm-link)]">
              {step}
            </span>
          ) : null}
          <h2 className="m-0 text-sm font-bold tracking-[-0.01em] text-[var(--sm-text)] sm:text-base">
            {title}
          </h2>
        </div>
        {description ? (
          <p className="mt-1 text-xs leading-5 text-[var(--sm-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className={gridClassName}>{children}</div>
    </div>
  );
}

export function SaveEditorErrorAlert({
  error,
  onDismiss,
  className = "mb-5",
}: SaveEditorErrorAlertProps) {
  if (!error) {
    return null;
  }

  return (
    <div
      role="alert"
      className={[
        "flex items-start justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-accent-coral)]/45 bg-[var(--sm-surface-subtle)] px-4 py-3 text-sm text-[var(--sm-accent-coral)]",
        className,
      ].join(" ")}
    >
      <div className="min-w-0 leading-6">
        <span className="font-semibold">Submission failed: </span>
        <span>{error}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-0.5 text-xs font-bold text-[var(--sm-accent-coral)] transition hover:bg-[var(--sm-surface)]"
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}

export function SaveEditorPreviewBanner({
  title = "Live preview",
  description = "Review how your submission will appear before publishing or sending it for moderator review.",
}: SaveEditorPreviewBannerProps) {
  return (
    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)]/60 bg-[var(--sm-surface-tint)]/55 px-4 py-3 text-xs sm:text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-[var(--sm-radius-pill)] bg-[var(--sm-primary)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-primary-contrast)]">
          {title}
        </span>
        <span className="text-[var(--sm-text-secondary)]">{description}</span>
      </div>
    </div>
  );
}

export function SaveEditorActionsRow({
  footerAction,
  previousLabel = "Previous",
  nextLabel = "Next",
  submitLabel = "Submit",
  showPrevious = false,
  showNext = false,
  previousDisabled = false,
  nextDisabled = false,
  submitDisabled = false,
  submitLoading = false,
  onPrevious,
  onNext,
  onSubmit,
}: SaveEditorActionsRowProps) {
  return (
    <div className="md:col-span-2 mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-5">
      <div>{footerAction}</div>
      <div className="flex flex-wrap justify-end gap-3">
        {showPrevious ? (
          <Button size="large" onClick={onPrevious} disabled={previousDisabled}>
            {previousLabel}
          </Button>
        ) : null}
        {showNext ? (
          <Button type="primary" size="large" onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </Button>
        ) : null}
        {onSubmit ? (
          <Button
            type="primary"
            size="large"
            loading={submitLoading}
            disabled={submitDisabled}
            onClick={onSubmit}
          >
            {submitLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
