"use client";

import Link from "next/link";
import { Button, Steps } from "antd";
import {
  ApartmentOutlined,
  AuditOutlined,
  CalendarOutlined,
  CommentOutlined,
  GiftOutlined,
  InboxOutlined,
  ReadOutlined,
  ShopOutlined,
  SwapOutlined,
  TagOutlined,
  TagsOutlined,
} from "@ant-design/icons";
import type { ComponentType, ReactNode } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAdminMessages } from "@/i18n/get-admin-messages";

export type SaveEditorEntityType =
  | "news"
  | "discussion"
  | "item"
  | "brand"
  | "site"
  | "event"
  | "request"
  | "program"
  | "item-family"
  | "item-category";

type SaveEditorTypeMeta = {
  label: string;
  shortDescription: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
};

const SAVE_EDITOR_TYPE_META: Record<SaveEditorEntityType, SaveEditorTypeMeta> = {
  news: {
    label: "News",
    shortDescription: "Share a deal, discount, or price drop.",
    Icon: ReadOutlined,
  },
  discussion: {
    label: "Discussion",
    shortDescription:
      "Start a discussion without required item, store, or price fields.",
    Icon: CommentOutlined,
  },
  item: {
    label: "Item",
    shortDescription: "Add a product or model to the catalog.",
    Icon: InboxOutlined,
  },
  brand: {
    label: "Brand",
    shortDescription: "Set up a manufacturer or brand profile.",
    Icon: TagOutlined,
  },
  site: {
    label: "Site",
    shortDescription: "Add a store, retailer, or marketplace.",
    Icon: ShopOutlined,
  },
  event: {
    label: "Event",
    shortDescription: "Share a sale event, holiday, or promotion.",
    Icon: CalendarOutlined,
  },
  request: {
    label: "Request",
    shortDescription: "Submit a general catalog or feature request.",
    Icon: AuditOutlined,
  },
  program: {
    label: "Program",
    shortDescription: "Create or update a brand/site benefit program.",
    Icon: GiftOutlined,
  },
  "item-family": {
    label: "Item family",
    shortDescription: "Manage the brand → family hierarchy.",
    Icon: ApartmentOutlined,
  },
  "item-category": {
    label: "Item category",
    shortDescription: "Manage the site → category hierarchy.",
    Icon: TagsOutlined,
  },
};

export function getSaveEditorTypeMeta(
  entityType: SaveEditorEntityType,
): SaveEditorTypeMeta {
  return SAVE_EDITOR_TYPE_META[entityType];
}

export function SaveEditorTypeBadge({
  entityType,
  label,
  className = "",
}: {
  entityType: SaveEditorEntityType;
  label?: string;
  className?: string;
}) {
  const locale = useLocaleOrDefault();
  const localizedLabel = getAdminMessages(locale).saveEditor.types[entityType].label;
  const { Icon } = SAVE_EDITOR_TYPE_META[entityType];
  return (
    <span
      data-testid={`editor-type-badge-${entityType}`}
      className={[
        "inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold tracking-[0.02em] text-[var(--sm-link)] align-middle",
        className,
      ].join(" ")}
    >
      <Icon aria-hidden className="text-[11px]" />
      <span>{label ?? localizedLabel}</span>
    </span>
  );
}

export function SaveEditorTitleWithType({
  title,
  entityType,
  typeLabel,
}: {
  title: ReactNode;
  entityType: SaveEditorEntityType;
  typeLabel?: string;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2.5">
      <span>{title}</span>
      <SaveEditorTypeBadge entityType={entityType} label={typeLabel} />
    </span>
  );
}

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
  /**
   * -1 = Step 1 (Type selection)
   *  0 = Step 2 (Details)
   *  1 = Step 3 (Preview)
   *  2 = Step 4 (Done)
   */
  currentStep: number;
  entityType?: SaveEditorEntityType;
  entityTypeLabel?: string;
  typeLabel?: string;
  detailsLabel?: string;
  previewLabel?: string;
  doneLabel?: string;
  includeTypeStep?: boolean;
  showPreviewStep?: boolean;
  onSelectTypeStep?: () => void;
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
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).saveEditor;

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
            {copy.openLogin}
          </Link>
        </div>
      ) : null}

      {showRequestNotice ? (
        <div
          role="status"
          className="mb-6 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]/60 px-5 py-3.5 text-sm leading-6 text-[var(--sm-text-secondary)]"
        >
          <span className="mr-2 inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border)]">
            {copy.reviewQueueBadge}
          </span>
          {requestPrompt}
        </div>
      ) : null}
    </>
  );
}

export function SaveEditorSteps({
  currentStep,
  entityType,
  entityTypeLabel,
  typeLabel,
  detailsLabel,
  previewLabel,
  doneLabel,
  includeTypeStep = true,
  showPreviewStep = true,
  onSelectTypeStep,
  className = "mb-6",
}: SaveEditorStepsProps) {
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).saveEditor;
  const effectiveTypeLabel = typeLabel ?? copy.stepType;
  const effectiveDetailsLabel = detailsLabel ?? copy.stepDetails;
  const effectivePreviewLabel = previewLabel ?? copy.stepPreview;
  const effectiveDoneLabel = doneLabel ?? copy.stepDone;
  const resolvedTypeName =
    entityTypeLabel ?? (entityType ? copy.types[entityType].label : null);
  const typeStepTitle = resolvedTypeName
    ? `${effectiveTypeLabel}: ${resolvedTypeName}`
    : effectiveTypeLabel;

  const items: Array<{ title: string }> = [];
  if (includeTypeStep) {
    items.push({ title: typeStepTitle });
  }
  items.push({ title: effectiveDetailsLabel });
  if (showPreviewStep) {
    items.push({ title: effectivePreviewLabel });
  }
  items.push({ title: effectiveDoneLabel });

  let resolvedCurrent = currentStep;
  if (includeTypeStep) {
    if (currentStep < 0) {
      resolvedCurrent = 0;
    } else if (!showPreviewStep && currentStep >= 2) {
      resolvedCurrent = 2;
    } else {
      resolvedCurrent = currentStep + 1;
    }
  } else if (!showPreviewStep && currentStep >= 2) {
    resolvedCurrent = 1;
  }

  const canChangeType = Boolean(includeTypeStep && onSelectTypeStep && currentStep === 0);

  return (
    <div
      className={[
        "flex flex-col gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6",
        className,
      ].join(" ")}
    >
      <div className="min-w-0 flex-1">
        <Steps current={resolvedCurrent} size="small" items={items} />
      </div>
      {canChangeType ? (
        <button
          type="button"
          onClick={onSelectTypeStep}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)] sm:self-center"
        >
          <SwapOutlined aria-hidden="true" className="text-[11px]" />
          <span>{copy.changeType}</span>
        </button>
      ) : null}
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
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).saveEditor;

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
        <span className="font-semibold">{copy.submissionFailedPrefix}</span>
        <span>{error}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={copy.dismissErrorAria}
          className="shrink-0 cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-0.5 text-xs font-bold text-[var(--sm-accent-coral)] transition hover:bg-[var(--sm-surface)]"
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}

export function SaveEditorPreviewBanner({
  title,
  description,
}: SaveEditorPreviewBannerProps) {
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).saveEditor;

  return (
    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)]/60 bg-[var(--sm-surface-tint)]/55 px-4 py-3 text-xs sm:text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-[var(--sm-radius-pill)] bg-[var(--sm-primary)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-primary-contrast)]">
          {title ?? copy.previewTitle}
        </span>
        <span className="text-[var(--sm-text-secondary)]">
          {description ?? copy.previewDescription}
        </span>
      </div>
    </div>
  );
}

export function SaveEditorActionsRow({
  footerAction,
  previousLabel,
  nextLabel,
  submitLabel,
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
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).saveEditor;

  return (
    <div className="md:col-span-2 mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-5">
      <div>{footerAction}</div>
      <div className="flex flex-wrap justify-end gap-3">
        {showPrevious ? (
          <Button size="large" onClick={onPrevious} disabled={previousDisabled}>
            {previousLabel ?? copy.previous}
          </Button>
        ) : null}
        {showNext ? (
          <Button type="primary" size="large" onClick={onNext} disabled={nextDisabled}>
            {nextLabel ?? copy.next}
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
            {submitLabel ?? copy.submit}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
