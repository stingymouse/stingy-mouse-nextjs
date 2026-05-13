import Link from "next/link";
import { Button, Steps } from "antd";
import { ReactNode } from "react";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";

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

export function SaveEditorNotices({
  showSignInNotice,
  signInPrompt,
  showRequestNotice,
  requestPrompt,
}: SaveEditorNoticesProps) {
  return (
    <>
      {showSignInNotice ? (
        <EmptyStateCard className="mb-6 p-5">
          {signInPrompt}{" "}
          <Link href="/login" className="font-medium text-[#007c83] underline">
            Open login
          </Link>
        </EmptyStateCard>
      ) : null}

      {showRequestNotice ? (
        <EmptyStateCard className="mb-6 p-5">{requestPrompt}</EmptyStateCard>
      ) : null}
    </>
  );
}

export function SaveEditorSteps({
  currentStep,
  detailsLabel = "Details",
  previewLabel = "Preview",
  doneLabel = "Done",
  className = "mb-8",
}: SaveEditorStepsProps) {
  return (
    <Steps
      current={currentStep}
      items={[
        { title: detailsLabel },
        { title: previewLabel },
        { title: doneLabel },
      ]}
      className={className}
    />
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
    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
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
